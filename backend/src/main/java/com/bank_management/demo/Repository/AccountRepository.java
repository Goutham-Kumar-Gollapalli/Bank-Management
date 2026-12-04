package com.bank_management.demo.Repository;

import com.bank_management.demo.entity.Account;
import com.bank_management.demo.entity.AccountStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.util.List;

@Repository
public interface AccountRepository extends JpaRepository<Account, Integer> {
    boolean existsByCustomer_Id(Long customerId);
    boolean existsByCustomer_IdAndIdNot(Long customerId, int id);
    boolean existsByAccountNumber(String accountNumber);
    java.util.Optional<Account> findByCustomer_Id(Long customerId);

    List<Account> findByCustomer_IdAndStatus(Long customerId, AccountStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from Account account join fetch account.customer "
            + "where account.id in :accountIds order by account.id")
    List<Account> findAllByIdsForUpdate(@Param("accountIds") List<Integer> accountIds);
}
