package com.bank_management.demo.service;

import com.bank_management.demo.Repository.AccountRepository;
import com.bank_management.demo.Repository.CustomerRepository;
import com.bank_management.demo.entity.Customer;
import com.bank_management.demo.util.PhoneNumbers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class CustomerService {
    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;

    public CustomerService(CustomerRepository customerRepository, AccountRepository accountRepository) {
        this.customerRepository = customerRepository;
        this.accountRepository = accountRepository;
    }

    public Customer customerAdd(Customer customer) {
        customer.setId(null);
        customer.setAccount(null);
        customer.setPhone(PhoneNumbers.normalize(customer.getPhone()));
        customer.setCreatedAt(LocalDateTime.now());
        return customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public List<Customer> findAll() {
        return customerRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Customer findById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
    }

    public Customer update(Long id, Customer changes) {
        Customer customer = findById(id);
        customer.setName(changes.getName());
        customer.setAge(changes.getAge());
        String phone = PhoneNumbers.normalize(changes.getPhone());
        if (customerRepository.existsByPhoneAndIdNot(phone, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That mobile number is already registered");
        }
        customer.setPhone(phone);
        customer.setEmail(changes.getEmail());
        customer.setAddress(changes.getAddress());
        return customerRepository.save(customer);
    }

    public void delete(Long id) {
        Customer customer = findById(id);
        if (accountRepository.existsByCustomer_Id(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Delete this customer's accounts before deleting the customer"
            );
        }
        customerRepository.delete(customer);
    }
}
