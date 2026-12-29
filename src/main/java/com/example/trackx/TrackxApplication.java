package com.example.trackx;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TrackxApplication {

	public static void main(String[] args) {

		SpringApplication.run(TrackxApplication.class, args);

	}
}