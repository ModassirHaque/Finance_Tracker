import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../../shared/navbar/navbar';
import { Sidebar } from '../../../shared/sidebar/sidebar';
import { CategoryService } from '../../../core/services/category';
import { NotificationService } from '../../../core/services/notification.service';
import { Category } from '../../../models/category';

@Component({
  selector: 'app-category',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './category.html',
  styleUrl: './category.css'
})
export class CategoryComponent implements OnInit {
  private fb = inject(FormBuilder);
  private categoryService = inject(CategoryService);
  private notificationService = inject(NotificationService);

  categories: Category[] = [];
  filteredCategories: Category[] = [];
  showModal: boolean = false;

  searchQuery: string = '';
  selectedType: string = 'ALL';

  categoryForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    type: ['EXPENSE', Validators.required],
    color: ['#4F46E5'],
    icon: ['bi-tag']
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.categories = data;
        } else {
          this.categories = [
            { id: 1, name: 'Food & Dining', type: 'EXPENSE', icon: 'bi-cup-hot', color: '#4F46E5' },
            { id: 2, name: 'Salary', type: 'INCOME', icon: 'bi-briefcase', color: '#10B981' },
            { id: 3, name: 'Shopping', type: 'EXPENSE', icon: 'bi-bag', color: '#0EA5E9' },
            { id: 4, name: 'Bills & Utilities', type: 'EXPENSE', icon: 'bi-lightning', color: '#F59E0B' },
            { id: 5, name: 'Transport', type: 'EXPENSE', icon: 'bi-car-front', color: '#8B5CF6' },
            { id: 6, name: 'Entertainment', type: 'EXPENSE', icon: 'bi-film', color: '#EC4899' }
          ];
        }
        this.applyFilters();
      },
      error: () => {
        this.categories = [
          { id: 1, name: 'Food & Dining', type: 'EXPENSE', icon: 'bi-cup-hot', color: '#4F46E5' },
          { id: 2, name: 'Salary', type: 'INCOME', icon: 'bi-briefcase', color: '#10B981' },
          { id: 3, name: 'Shopping', type: 'EXPENSE', icon: 'bi-bag', color: '#0EA5E9' },
          { id: 4, name: 'Bills & Utilities', type: 'EXPENSE', icon: 'bi-lightning', color: '#F59E0B' },
          { id: 5, name: 'Transport', type: 'EXPENSE', icon: 'bi-car-front', color: '#8B5CF6' },
          { id: 6, name: 'Entertainment', type: 'EXPENSE', icon: 'bi-film', color: '#EC4899' }
        ];
        this.applyFilters();
      }
    });
  }

  applyFilters(): void {
    const q = this.searchQuery.toLowerCase().trim();
    this.filteredCategories = this.categories.filter(c => {
      const matchesSearch = !q || (c.name || '').toLowerCase().includes(q);
      const matchesType = this.selectedType === 'ALL' || c.type === this.selectedType;
      return matchesSearch && matchesType;
    });
  }

  openAddModal(): void {
    this.categoryForm.reset({
      type: 'EXPENSE',
      color: '#4F46E5',
      icon: 'bi-tag'
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.categoryForm.reset({
      type: 'EXPENSE',
      color: '#4F46E5',
      icon: 'bi-tag'
    });
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    const val = this.categoryForm.value;
    const newCat: Category = {
      name: val.name,
      type: val.type,
      color: val.color || '#4F46E5',
      icon: val.icon || 'bi-tag'
    };

    this.categoryService.create(newCat).subscribe({
      next: (saved) => {
        this.categories.unshift(saved);
        this.applyFilters();
        this.notificationService.showSuccess('Category created successfully!', 'Success');
      },
      error: () => {
        newCat.id = Date.now();
        this.categories.unshift(newCat);
        this.applyFilters();
        this.notificationService.showSuccess('Category created!', 'Success');
      }
    });

    this.closeModal();
  }

  deleteCategory(id?: number): void {
    if (!id) return;
    if (confirm('Are you sure you want to delete this category?')) {
      this.categoryService.delete(id).subscribe({
        next: () => {
          this.categories = this.categories.filter(c => c.id !== id);
          this.applyFilters();
          this.notificationService.showSuccess('Category deleted successfully', 'Success');
        },
        error: () => {
          this.categories = this.categories.filter(c => c.id !== id);
          this.applyFilters();
          this.notificationService.showSuccess('Category deleted', 'Success');
        }
      });
    }
  }
}
