import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BotService, BotMessage } from '../../core/services/bot.service';
import { NotificationService } from '../../core/services/notification.service';

interface QuickPrompt {
  label: string;
  query: string;
  icon: string;
}

@Component({
  selector: 'app-bot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bot.html',
  styleUrl: './bot.css'
})
export class BotComponent implements OnInit, AfterViewChecked {
  public botService = inject(BotService);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;
  @ViewChild('queryInput') private queryInput!: ElementRef<HTMLTextAreaElement>;

  userQuery: string = '';
  shouldScroll: boolean = false;
  isListening: boolean = false;
  private recognition: any = null;

  quickPrompts: QuickPrompt[] = [
    { label: 'Check Balance', query: 'Show my total balance', icon: 'bi-wallet2' },
    { label: 'Monthly Expenses', query: 'How much did I spend this month?', icon: 'bi-pie-chart' },
    { label: 'Budget Alerts', query: 'Check my budget status', icon: 'bi-shield-exclamation' },
    { label: 'Add Transaction', query: 'How to add a new transaction?', icon: 'bi-plus-circle' }
  ];

  ngOnInit(): void {
    this.botService.messages$.subscribe(() => {
      this.shouldScroll = true;
    });

    this.initSpeechRecognition();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  toggleChat(): void {
    this.botService.toggleChat();
  }

  closeChat(): void {
    this.botService.closeChat();
  }

  clearChat(): void {
    this.botService.clearChat();
  }

  clearInput(): void {
    this.userQuery = '';
    if (this.queryInput && this.queryInput.nativeElement) {
      this.queryInput.nativeElement.focus();
    }
  }

  handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  sendMessage(): void {
    if (!this.userQuery || !this.userQuery.trim()) return;
    const query = this.userQuery.trim();
    this.userQuery = '';
    this.botService.sendMessage(query);
  }

  selectSuggestion(suggestionText: string): void {
    const cleaned = suggestionText.replace(/^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\s*/u, '');
    this.botService.sendMessage(cleaned);
  }

  useQuickPrompt(prompt: QuickPrompt): void {
    this.botService.sendMessage(prompt.query);
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
    if (window.innerWidth < 768) {
      this.botService.closeChat();
    }
  }

  toggleVoiceInput(): void {
    if (!this.recognition) {
      this.notificationService.showWarning('Voice dictation is not supported in this browser.', 'Speech Recognition');
      return;
    }

    if (this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    } else {
      try {
        this.recognition.start();
        this.isListening = true;
        this.notificationService.showInfo('Listening... speak now', 'Finny Voice AI');
      } catch (err) {
        this.isListening = false;
      }
    }
  }

  private initSpeechRecognition(): void {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          this.userQuery = transcript;
          this.sendMessage();
        }
        this.isListening = false;
      };

      this.recognition.onerror = () => {
        this.isListening = false;
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };
    }
  }

  private scrollToBottom(): void {
    try {
      if (this.scrollContainer && this.scrollContainer.nativeElement) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    } catch {
      // scroll fallback
    }
  }
}
