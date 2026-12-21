
package com.example.trackx.Exception;

public class ShipmentNotFoundException
        extends RuntimeException {

    public ShipmentNotFoundException(String message) {
        super(message);
    }
}
