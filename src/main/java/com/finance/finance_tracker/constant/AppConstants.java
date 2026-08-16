package com.finance.finance_tracker.constant;

public class AppConstants {

    private AppConstants() {}

    public static final String SECRET_KEY =
            "FinanceTrackerApplicationJWTSecretKey12345678901234567890";

    public static final long JWT_EXPIRATION =
            1000L * 60 * 60 * 24;

    public static final String TOKEN_PREFIX = "Bearer ";

    public static final String HEADER = "Authorization";

}