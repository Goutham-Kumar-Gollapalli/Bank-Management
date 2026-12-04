package com.bank_management.demo;

import com.bank_management.demo.dto.AccountRequest;
import com.bank_management.demo.dto.AccountResponse;
import com.bank_management.demo.dto.CustomerRegistrationRequest;
import com.bank_management.demo.dto.TransactionResponse;
import com.bank_management.demo.dto.TransferRequest;
import com.bank_management.demo.entity.AccountStatus;
import com.bank_management.demo.entity.AccountType;
import com.bank_management.demo.entity.Customer;
import com.bank_management.demo.entity.Staff;
import com.bank_management.demo.Repository.StaffRepository;
import com.bank_management.demo.service.AccountService;
import com.bank_management.demo.service.AuthService;
import com.bank_management.demo.service.CustomerService;
import com.bank_management.demo.service.TransactionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:banktest;DB_CLOSE_DELAY=-1",
		"spring.datasource.driver-class-name=org.h2.Driver",
		"spring.datasource.username=sa",
		"spring.datasource.password=",
		"spring.jpa.hibernate.ddl-auto=create-drop"
})
@Transactional
class DemoApplicationTests {
	@Autowired
	private CustomerService customerService;

	@Autowired
	private AccountService accountService;

	@Autowired
	private TransactionService transactionService;

	@Autowired
	private AuthService authService;

	@Autowired
	private StaffRepository staffRepository;

	@Test
	void staffRecordsCanBePersisted() {
		Staff staff = new Staff();
		staff.setName("Bank Administrator");
		staff.setPhone("919876543210");
		staff.setEmail("admin@example.com");
		staff.setPasswordHash("hashed-password");

		Staff saved = staffRepository.saveAndFlush(staff);

		assertTrue(saved.getId() > 0);
		assertEquals("Bank Administrator", staffRepository.findByPhone("919876543210").orElseThrow().getName());
		assertTrue(saved.isEnabled());
		assertTrue(saved.getCreatedAt() != null);
	}

	@Test
	void signupCreatesOneAccountAndRejectsDuplicateMobileNumbers() {
		CustomerRegistrationRequest registration = new CustomerRegistrationRequest(
				"Nina Rao",
				28,
				"+91 98765 43210",
				"nina@example.com",
				"Pune",
				"long-secure-password"
		);
		authService.register(registration);

		Customer customer = customerService.findAll().get(0);
		assertEquals("919876543210", customer.getPhone());
		assertTrue(customer.getPasswordHash() != null);
		assertTrue(!customer.getPasswordHash().equals(registration.password()));
		assertEquals(1, accountService.findAll().size());
		assertEquals(new BigDecimal("0.00"), accountService.findAll().get(0).balance());
		assertThrows(ResponseStatusException.class, () -> authService.register(new CustomerRegistrationRequest(
				"Another Customer",
				30,
				"919876543210",
				"another@example.com",
				"Pune",
				"another-secure-password"
		)));
		assertThrows(ResponseStatusException.class, () -> accountService.create(new AccountRequest(
				"NS-SECOND",
				AccountType.SAVINGS,
				BigDecimal.ZERO,
				AccountStatus.ACTIVE,
				customer.getId()
		)));
	}

	@Test
	void customerCrudOperations() {
		Customer customer = customerService.customerAdd(newCustomer("customer@example.com"));
		assertTrue(customer.getId() > 0);
		assertEquals("Maya Patel", customerService.findById(customer.getId()).getName());

		Customer changes = newCustomer("updated@example.com");
		changes.setName("Maya Singh");
		Customer updated = customerService.update(customer.getId(), changes);
		assertEquals("Maya Singh", updated.getName());
		assertEquals("updated@example.com", updated.getEmail());

		customerService.delete(customer.getId());
		assertThrows(ResponseStatusException.class, () -> customerService.findById(customer.getId()));
	}

	@Test
	void accountCrudRequiresCustomerAndProtectsCustomerDeletion() {
		Customer customer = customerService.customerAdd(newCustomer("account-owner@example.com"));
		AccountRequest request = new AccountRequest(
				"NS-001",
				AccountType.SAVINGS,
				new BigDecimal("1250.00"),
				AccountStatus.ACTIVE,
				customer.getId()
		);
		AccountResponse account = accountService.create(request);
		assertEquals(customer.getId(), account.customerId());
		assertEquals(new BigDecimal("1250.00"), account.balance());
		assertThrows(ResponseStatusException.class, () -> customerService.delete(customer.getId()));

		Customer anotherCustomerRecord = newCustomer("another-owner@example.com");
		anotherCustomerRecord.setPhone("+919876543212");
		Customer anotherCustomer = customerService.customerAdd(anotherCustomerRecord);
		accountService.create(new AccountRequest(
				"NS-002",
				AccountType.SAVINGS,
				BigDecimal.ZERO,
				AccountStatus.ACTIVE,
				anotherCustomer.getId()
		));
		assertThrows(ResponseStatusException.class, () -> accountService.update(account.id(), new AccountRequest(
				"NS-001",
				AccountType.SAVINGS,
				new BigDecimal("1250.00"),
				AccountStatus.ACTIVE,
				anotherCustomer.getId()
		)));

		AccountRequest changes = new AccountRequest(
				"NS-001",
				AccountType.CURRENT,
				new BigDecimal("1250.00"),
				AccountStatus.BLOCKED,
				customer.getId()
		);
		AccountResponse updated = accountService.update(account.id(), changes);
		assertEquals(AccountType.CURRENT, updated.accountType());
		assertEquals(AccountStatus.BLOCKED, updated.status());
		assertEquals(new BigDecimal("1250.00"), updated.balance());
		assertThrows(ResponseStatusException.class, () -> accountService.update(account.id(), new AccountRequest(
				"NS-001",
				AccountType.CURRENT,
				new BigDecimal("1500.00"),
				AccountStatus.BLOCKED,
				customer.getId()
		)));
		assertEquals(2, accountService.findAll().size());

		accountService.delete(account.id());
		assertEquals(1, accountService.findAll().size());
		customerService.delete(customer.getId());
	}

	@Test
	void phoneBasedTransferUpdatesBothBalancesAndPersistsHistory() {
		Customer sender = newCustomer("sender@example.com");
		sender.setPhone("+91 98765 43210");
		sender = customerService.customerAdd(sender);
		Long senderId = sender.getId();

		Customer recipient = newCustomer("recipient@example.com");
		recipient.setName("Aarav Shah");
		recipient.setPhone("+91 90000 11111");
		recipient = customerService.customerAdd(recipient);

		AccountResponse senderAccount = accountService.create(new AccountRequest(
				"NS-SENDER-01",
				AccountType.SAVINGS,
				new BigDecimal("1000.00"),
				AccountStatus.ACTIVE,
				sender.getId()
		));
		AccountResponse recipientAccount = accountService.create(new AccountRequest(
				"NS-RECIPIENT-01",
				AccountType.SAVINGS,
				new BigDecimal("25.00"),
				AccountStatus.ACTIVE,
				recipient.getId()
		));

		assertEquals(1, transactionService.findActiveAccountsByPhone("919876543210").size());
		assertThrows(ResponseStatusException.class, () -> transactionService.transfer(senderId, new TransferRequest(
				"+91 90000-11111",
				new BigDecimal("125.555"),
				"Invalid precision"
		)));
		TransactionResponse transfer = transactionService.transfer(senderId, new TransferRequest(
				"+91 90000-11111",
				new BigDecimal("125.50"),
				"Shared expenses"
		));

		assertEquals("COMPLETED", transfer.status().name());
		assertEquals("Maya Patel", transfer.senderName());
		assertEquals("Aarav Shah", transfer.recipientName());
		assertEquals(new BigDecimal("874.50"), accountService.findById(senderAccount.id()).balance());
		assertEquals(new BigDecimal("150.50"), accountService.findById(recipientAccount.id()).balance());
		assertEquals(transfer.reference(), transactionService.findAll().get(0).reference());
		assertThrows(ResponseStatusException.class, () -> accountService.delete(senderAccount.id()));
		Customer replacementOwnerRecord = newCustomer("replacement-owner@example.com");
		replacementOwnerRecord.setPhone("+919876543213");
		Customer replacementOwner = customerService.customerAdd(replacementOwnerRecord);
		assertThrows(ResponseStatusException.class, () -> accountService.update(senderAccount.id(), new AccountRequest(
				"NS-SENDER-01",
				AccountType.SAVINGS,
				new BigDecimal("874.50"),
				AccountStatus.ACTIVE,
				replacementOwner.getId()
		)));
		assertThrows(ResponseStatusException.class, () -> transactionService.transfer(senderId, new TransferRequest(
				"+919000011111",
				new BigDecimal("1000.00"),
				null
		)));
	}

	private Customer newCustomer(String email) {
		Customer customer = new Customer();
		customer.setName("Maya Patel");
		customer.setAge(32);
		customer.setPhone("+919876543210");
		customer.setEmail(email);
		customer.setAddress("Mumbai");
		return customer;
	}
}
