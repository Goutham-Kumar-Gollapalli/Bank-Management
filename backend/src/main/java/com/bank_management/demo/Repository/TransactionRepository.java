package com.bank_management.demo.Repository;

import com.bank_management.demo.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findAllByOrderByCreatedAtDesc();

    @Query("select transaction from Transaction transaction "
            + "where transaction.senderAccount.customer.id = :customerId "
            + "or transaction.recipientAccount.customer.id = :customerId "
            + "order by transaction.createdAt desc")
    List<Transaction> findForCustomer(@Param("customerId") Long customerId);

    boolean existsBySenderAccount_IdOrRecipientAccount_Id(int senderAccountId, int recipientAccountId);
}
