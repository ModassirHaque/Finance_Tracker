package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.BotChatRequest;
import com.finance.finance_tracker.dto.BotChatResponse;
import com.finance.finance_tracker.service.BotService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bot")
@RequiredArgsConstructor
@Tag(name = "Bot Assistant", description = "AI Assistant Chatbot APIs")
public class BotController {

    private final BotService botService;

    @Operation(
            summary = "Chat with Bot",
            description = "Processes financial queries for the user"
    )
    @PostMapping("/chat")
    public BotChatResponse chat(@RequestBody BotChatRequest request) {
        return botService.processMessage(request);
    }
}
