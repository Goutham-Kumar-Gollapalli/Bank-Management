package com.bank_management.demo.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Table(name="customers")
public class Customer {
    @Id
    @GeneratedValue(strategy =GenerationType.IDENTITY)
    private Long id;

    private String name;
    private int age;
    @Column(unique = true, nullable = false, length = 30)
    private String phone;
    @Column(unique = true,nullable = false)
    private String email;
    private String address;
    private LocalDateTime createdAt;
    @JsonIgnore
    @Column(nullable = true, length = 100)
    private String passwordHash;

    @OneToOne(mappedBy = "customer")
    @JsonIgnore
    private Account account;
}
