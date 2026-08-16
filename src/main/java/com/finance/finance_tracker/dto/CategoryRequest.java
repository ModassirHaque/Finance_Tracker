package com.finance.finance_tracker.dto;

import com.finance.finance_tracker.enums.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CategoryRequest {

    @NotBlank
    private String name;

    @NotNull
    private CategoryType type;

    private String icon;

    private String color;
}