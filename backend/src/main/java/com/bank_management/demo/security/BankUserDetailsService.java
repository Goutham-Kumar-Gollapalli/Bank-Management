package com.bank_management.demo.security;

import com.bank_management.demo.Repository.CustomerRepository;
import com.bank_management.demo.entity.Customer;
import com.bank_management.demo.util.PhoneNumbers;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class BankUserDetailsService implements UserDetailsService {
    private final CustomerRepository customerRepository;
    private final String staffPhone;
    private final UserDetails staffUser;

    public BankUserDetailsService(
            CustomerRepository customerRepository,
            PasswordEncoder passwordEncoder,
            @Value("${bank.staff.phone:}") String configuredStaffPhone,
            @Value("${bank.staff.password:}") String configuredStaffPassword
    ) {
        this.customerRepository = customerRepository;
        if (configuredStaffPhone.isBlank() || configuredStaffPassword.isBlank()) {
            this.staffPhone = null;
            this.staffUser = null;
        } else {
            this.staffPhone = PhoneNumbers.normalize(configuredStaffPhone);
            this.staffUser = User.withUsername(staffPhone)
                    .password(passwordEncoder.encode(configuredStaffPassword))
                    .roles("STAFF")
                    .build();
        }
    }

    public boolean isStaffConfigured() {
        return staffUser != null;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        if (staffUser != null && staffPhone.equals(username)) {
            return staffUser;
        }
        Customer customer = customerRepository.findByPhone(username)
                .orElseThrow(() -> new UsernameNotFoundException("Invalid mobile number or password"));
        if (customer.getPasswordHash() == null || customer.getPasswordHash().isBlank()) {
            throw new UsernameNotFoundException("Customer login has not been set up");
        }
        return new CustomerPrincipal(customer.getId(), customer.getPhone(), customer.getPasswordHash());
    }
}
