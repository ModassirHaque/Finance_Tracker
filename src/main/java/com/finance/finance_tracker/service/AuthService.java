package com.finance.finance_tracker.service;

import com.finance.finance_tracker.dto.LoginRequest;
import com.finance.finance_tracker.dto.LoginResponse;
import com.finance.finance_tracker.dto.RegisterRequest;
import com.finance.finance_tracker.dto.RegisterResponse;

public interface AuthService {

    RegisterResponse register(RegisterRequest request);

    LoginResponse login(LoginRequest request);

}