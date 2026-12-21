package com.example.trackx.Service;

import com.example.trackx.Entity.Shipment;

import org.springframework.messaging.simp.SimpMessagingTemplate;

import org.springframework.stereotype.Service;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;

@Service
public class ShipmentWebSocketService {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    ShipmentWebSocketService.class
            );

    private final SimpMessagingTemplate messagingTemplate;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public ShipmentWebSocketService(
            SimpMessagingTemplate messagingTemplate
    ) {

        this.messagingTemplate = messagingTemplate;
    }

    // ==========================================
    // NOTIFY CUSTOMER ABOUT SHIPMENT UPDATE
    // ==========================================

    public void notifyShipmentUpdate(
            Shipment shipment,
            String eventType
    ) {

        if (shipment == null) {

            return;
        }

        String customerEmail =
                shipment.getCustomerEmail();

        if (customerEmail == null
                || customerEmail.isBlank()) {

            return;
        }

        ShipmentUpdateMessage message =
                new ShipmentUpdateMessage(
                        shipment.getId(),
                        shipment.getTrackingNumber(),
                        eventType,
                        LocalDateTime.now()
                );

        // ======================================
        // SEND ONLY AFTER DATABASE COMMIT
        // ======================================

        if (TransactionSynchronizationManager
                .isActualTransactionActive()
                &&
                TransactionSynchronizationManager
                        .isSynchronizationActive()) {

            TransactionSynchronizationManager
                    .registerSynchronization(
                            new TransactionSynchronization() {

                                @Override
                                public void afterCommit() {

                                    sendToCustomer(
                                            customerEmail,
                                            message
                                    );
                                }
                            }
                    );

        } else {

            sendToCustomer(
                    customerEmail,
                    message
            );
        }
    }

    // ==========================================
    // SEND PRIVATE CUSTOMER MESSAGE
    // ==========================================

    private void sendToCustomer(
            String customerEmail,
            ShipmentUpdateMessage message
    ) {

        try {

            messagingTemplate.convertAndSendToUser(
                    customerEmail,
                    "/queue/shipments",
                    message
            );

            logger.info(
                    "Shipment notification sent. ID: {}, Event: {}",
                    message.shipmentId(),
                    message.eventType()
            );

        } catch (RuntimeException exception) {

            logger.error(
                    "Failed to send shipment notification. ID: {}",
                    message.shipmentId(),
                    exception
            );
        }
    }

    // ==========================================
    // WEBSOCKET MESSAGE STRUCTURE
    // ==========================================

    public record ShipmentUpdateMessage(

            Long shipmentId,

            String trackingNumber,

            String eventType,

            LocalDateTime updatedAt

    ) {}
}