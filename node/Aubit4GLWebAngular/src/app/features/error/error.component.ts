import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * ErrorComponent
 * 
 * Displays error or 404 not found page.
 */
@Component({
  standalone: true,
  selector: 'app-error',
  template: `
    <div class="error-page">
      <div class="error-container">
        <h1>404 Error</h1>
        <p>Page not found</p>
        <p class="error-message">The page you are looking for does not exist.</p>
        <a routerLink="/login" class="error-link">Return to Login</a>
      </div>
    </div>
  `,
  styles: [`
    .error-page {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background-color: #000;
      color: #0f0;
      font-family: 'Courier New', monospace;
    }

    .error-container {
      border: 2px solid #0f0;
      padding: 40px;
      text-align: center;
      max-width: 500px;
    }

    .error-container h1 {
      font-size: 48px;
      margin: 0 0 20px 0;
    }

    .error-container p {
      font-size: 16px;
      margin: 10px 0;
    }

    .error-message {
      font-size: 14px;
      margin-top: 20px;
      opacity: 0.8;
    }

    .error-link {
      display: inline-block;
      margin-top: 20px;
      padding: 10px 20px;
      background-color: #0f0;
      color: #000;
      text-decoration: none;
      font-weight: bold;
      border: 2px solid #0f0;
      cursor: pointer;
    }

    .error-link:hover {
      background-color: #000;
      color: #0f0;
    }
  `],
  imports: [CommonModule, RouterLink]
})
export class ErrorComponent {}
