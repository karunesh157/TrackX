import { Client } from "@stomp/stompjs";
import { getToken } from "./authApi";

// ==========================================
// WEBSOCKET SERVER URL
// ==========================================

const WS_PROTOCOL =
    window.location.protocol === "https:"
        ? "wss"
        : "ws";

const WS_URL =
    `${WS_PROTOCOL}://${window.location.host}/ws`;

// ==========================================
// CONNECT SHIPMENT WEBSOCKET
// ==========================================

export function connectShipmentWebSocket(
    onUpdate,
    onConnectionChange = () => {}
) {

    const token = getToken();

    if (!token) {

        onConnectionChange(false);

        return () => {};
    }

    let disposed = false;

    // ======================================
    // CREATE STOMP CLIENT
    // ======================================

    const client = new Client({

        brokerURL: WS_URL,

        // JWT authentication

        connectHeaders: {
            Authorization: `Bearer ${token}`
        },

        // Automatically reconnect after 5 seconds

        reconnectDelay: 5000,

        connectionTimeout: 10000,

        // Heartbeat configuration

        heartbeatIncoming: 10000,

        heartbeatOutgoing: 10000,

        // Disable unnecessary debug messages

        debug: () => {}
    });

    // ======================================
    // REFRESH TOKEN BEFORE CONNECTION
    // ======================================

    client.beforeConnect = async () => {

        const latestToken = getToken();

        if (!latestToken || disposed) {

            void client.deactivate();

            return;
        }

        client.connectHeaders = {
            Authorization: `Bearer ${latestToken}`
        };
    };

    // ======================================
    // SUCCESSFUL CONNECTION
    // ======================================

    client.onConnect = () => {

        if (disposed) {

            void client.deactivate();

            return;
        }

        console.log(
            "TrackX WebSocket connected"
        );

        onConnectionChange(true);

        // Subscribe to private shipment updates

        client.subscribe(
            "/user/queue/shipments",
            (message) => {

                if (disposed) {

                    return;
                }

                try {

                    const shipmentUpdate =
                        JSON.parse(message.body);

                    console.log(
                        "Shipment update received:",
                        shipmentUpdate
                    );

                    if (
                        typeof onUpdate === "function"
                    ) {

                        onUpdate(shipmentUpdate);
                    }

                } catch (error) {

                    console.error(
                        "Failed to process shipment update:",
                        error
                    );
                }
            }
        );
    };

    // ======================================
    // STOMP SERVER ERROR
    // ======================================

    client.onStompError = (frame) => {

        if (disposed) {

            return;
        }

        console.error(
            "STOMP error:",
            frame.headers.message
        );

        onConnectionChange(false);

        // Stop retrying rejected STOMP connections

        void client.deactivate();
    };

    // ======================================
    // WEBSOCKET ERROR
    // ======================================

    client.onWebSocketError = () => {

        if (disposed) {

            return;
        }

        console.error(
            "WebSocket connection error"
        );

        onConnectionChange(false);
    };

    // ======================================
    // CONNECTION CLOSED
    // ======================================

    client.onWebSocketClose = () => {

        if (disposed) {

            return;
        }

        console.log(
            "TrackX WebSocket disconnected"
        );

        onConnectionChange(false);
    };

    // ======================================
    // ACTIVATE CONNECTION
    // ======================================

    client.activate();

    // ======================================
    // CLEANUP CONNECTION
    // ======================================

    return () => {

        disposed = true;

        void client.deactivate();
    };
}