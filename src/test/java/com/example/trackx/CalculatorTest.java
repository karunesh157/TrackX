package com.example.trackx;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CalculatorTest {

    private final Calculator calculator = new Calculator();

    @Test
    void addition() {
        int result = calculator.add(7, 3);
        assertEquals(10, result);
    }

    @Test
    void subtraction() {
        int result = calculator.subtract(7, 3);
        assertEquals(4, result);
    }

    @Test
    void multiplication() {
        int result = calculator.multiply(7, 3);
        assertEquals(21, result);
    }

    @Test
    void division() {
        int result = calculator.divide(12, 3);
        assertEquals(4, result);
    }

    @Test
    void divisionByZeroThrowsArithmeticException() {
        assertThrows(ArithmeticException.class, () -> calculator.divide(12, 0));
    }

    private static class Calculator {
        int add(int a, int b) {
            return a + b;
        }

        int subtract(int a, int b) {
            return a - b;
        }

        int multiply(int a, int b) {
            return a * b;
        }

        int divide(int a, int b) {
            return a / b;
        }
    }
}
