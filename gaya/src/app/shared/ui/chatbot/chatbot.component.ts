import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="chatbot-container" *ngIf="isVisible">
      <button class="chatbot-toggle" (click)="toggleChat()" [class.active]="isOpen">
        <svg *ngIf="!isOpen" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <svg *ngIf="isOpen" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>

      <div class="chatbot-window" *ngIf="isOpen">
        <div class="chatbot-header">
          <h3>Assistant GAYA</h3>
          <span class="status">● En ligne</span>
        </div>

        <div class="chatbot-messages">
          <div class="message bot">
            <div class="message-content">
              Bonjour ! Je suis l'assistant virtuel de GAYA. Comment puis-je vous aider ?
            </div>
          </div>
        </div>

        <div class="chatbot-input">
          <input type="text" placeholder="Tapez votre message..." [(ngModel)]="message" (keyup.enter)="sendMessage()">
          <button (click)="sendMessage()" [disabled]="!message.trim()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22,2 15,22 11,13 2,9"></polygon>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .chatbot-container {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 1000;
    }

    .chatbot-toggle {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: var(--brand, #006258);
      border: none;
      color: white;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transition: all 0.3s ease;
    }

    .chatbot-toggle:hover {
      transform: scale(1.05);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    }

    .chatbot-toggle.active {
      background: #dc2626;
    }

    .chatbot-window {
      position: absolute;
      bottom: 80px;
      right: 0;
      width: 350px;
      height: 500px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: slideUp 0.3s ease;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .chatbot-header {
      padding: 16px 20px;
      background: var(--brand, #006258);
      color: white;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .chatbot-header h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }

    .status {
      font-size: 12px;
      opacity: 0.8;
    }

    .chatbot-messages {
      flex: 1;
      padding: 16px;
      overflow-y: auto;
      background: #f8fafc;
    }

    .message {
      margin-bottom: 12px;
    }

    .message-content {
      padding: 12px 16px;
      border-radius: 18px;
      max-width: 80%;
      word-wrap: break-word;
    }

    .message.bot .message-content {
      background: white;
      color: #374151;
      border: 1px solid #e5e7eb;
    }

    .message.user {
      text-align: right;
    }

    .message.user .message-content {
      background: var(--brand, #006258);
      color: white;
      margin-left: auto;
    }

    .chatbot-input {
      padding: 16px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      gap: 8px;
      background: white;
    }

    .chatbot-input input {
      flex: 1;
      padding: 12px 16px;
      border: 1px solid #d1d5db;
      border-radius: 24px;
      outline: none;
      font-size: 14px;
    }

    .chatbot-input input:focus {
      border-color: var(--brand, #006258);
    }

    .chatbot-input button {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--brand, #006258);
      border: none;
      color: white;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    }

    .chatbot-input button:hover:not(:disabled) {
      background: #004d47;
    }

    .chatbot-input button:disabled {
      background: #d1d5db;
      cursor: not-allowed;
    }

    @media (max-width: 480px) {
      .chatbot-window {
        width: calc(100vw - 40px);
        height: calc(100vh - 140px);
        bottom: 80px;
        right: 20px;
      }
    }
  `]
})
export class ChatbotComponent {
  isVisible = true;
  isOpen = false;
  message = '';

  toggleChat() {
    this.isOpen = !this.isOpen;
  }

  sendMessage() {
    if (this.message.trim()) {
      // Ici on pourrait envoyer le message à un service de chat
      console.log('Message envoyé:', this.message);
      this.message = '';
    }
  }
}