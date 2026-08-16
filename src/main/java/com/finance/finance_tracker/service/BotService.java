package com.finance.finance_tracker.service;

import com.finance.finance_tracker.dto.BotChatRequest;
import com.finance.finance_tracker.dto.BotChatResponse;
import com.finance.finance_tracker.dto.DashboardResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BotService {

    private final DashboardService dashboardService;

    public BotChatResponse processMessage(BotChatRequest request) {
        String msg = request.getMessage() != null ? request.getMessage().toLowerCase() : "";
        DashboardResponse dashboard = dashboardService.getDashboard();

        List<String> defaultSuggestions = Arrays.asList(
                "💰 What is my total balance?",
                "📊 Spending by category",
                "⚠️ Any budget warnings?",
                "💡 Give me savings tips"
        );

        BigDecimal balance = dashboard.getCurrentBalance() != null ? dashboard.getCurrentBalance() : BigDecimal.ZERO;
        BigDecimal income = dashboard.getTotalIncome() != null ? dashboard.getTotalIncome() : BigDecimal.ZERO;
        BigDecimal expense = dashboard.getTotalExpense() != null ? dashboard.getTotalExpense() : BigDecimal.ZERO;

        if (msg.contains("balance") || msg.contains("worth")) {
            String reply = String.format("Your current total balance is ₹ %s. Total income: ₹ %s, Total expenses: ₹ %s.",
                    balance, income, expense);
            return BotChatResponse.builder()
                    .reply(reply)
                    .suggestions(defaultSuggestions)
                    .build();
        }

        if (msg.contains("budget") || msg.contains("limit")) {
            String reply = String.format("You have %d active budget(s) set up. Total recorded expenses are ₹ %s.",
                    dashboard.getTotalBudgets() != null ? dashboard.getTotalBudgets() : 0, expense);
            return BotChatResponse.builder()
                    .reply(reply)
                    .suggestions(defaultSuggestions)
                    .build();
        }

        return BotChatResponse.builder()
                .reply("Hello! I am Finny, your Smart Finance Assistant. How can I help you manage your finances today?")
                .suggestions(defaultSuggestions)
                .build();
    }
}
