package com.bekotravel.busreservation.reservation.repository;

import com.bekotravel.busreservation.reservation.entity.ReservationPassenger;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ReservationPassengerRepository extends JpaRepository<ReservationPassenger, UUID> {
}
