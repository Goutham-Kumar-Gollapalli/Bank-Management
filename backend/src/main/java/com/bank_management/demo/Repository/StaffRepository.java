package com.bank_management.demo.Repository;

import com.bank_management.demo.entity.Staff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {
    Optional<Staff> findByPhone(String phone);
    boolean existsByPhone(String phone);
}
