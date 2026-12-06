import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';

import { AuthService, AvailableApplication } from '../../core/auth.service';

/**
 * LoginComponent
 * 
 * User authentication interface.
 * Allows user to select a 4GL program and enter credentials.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatCardModule
  ],
  template: `
    <div class="login-container">
      <mat-card class="login-card">
        <mat-card-header>
          <mat-card-title>Aubit 4GL Web Interface</mat-card-title>
          <mat-card-subtitle>Please log in to continue</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            
            <!-- Application Selection -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Application</mat-label>
              <mat-select formControlName="program" [disabled]="loading">
                <mat-option *ngFor="let app of applications" [value]="app.name">
                  {{ app.name }}
                </mat-option>
              </mat-select>
              <mat-error *ngIf="loginForm.get('program')?.hasError('required')">
                Please select an application
              </mat-error>
            </mat-form-field>

            <!-- Username -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Username</mat-label>
              <input 
                matInput 
                formControlName="username" 
                autocomplete="username"
                [disabled]="loading">
              <mat-error *ngIf="loginForm.get('username')?.hasError('required')">
                Username is required
              </mat-error>
            </mat-form-field>

            <!-- Password -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input 
                matInput 
                type="password" 
                formControlName="password" 
                autocomplete="current-password"
                [disabled]="loading">
              <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
                Password is required
              </mat-error>
            </mat-form-field>

            <!-- Error Message -->
            <div class="error-message" *ngIf="errorMessage">
              <mat-error>{{ errorMessage }}</mat-error>
            </div>

            <!-- Login Button -->
            <button 
              mat-raised-button 
              color="primary" 
              type="submit" 
              class="full-width login-button"
              [disabled]="loading || loginForm.invalid">
              <span *ngIf="!loading">Log In</span>
              <mat-spinner *ngIf="loading" diameter="20"></mat-spinner>
            </button>
          </form>
        </mat-card-content>

        <mat-card-footer>
          <p class="footer-text">
            Aubit 4GL Open Source Project
          </p>
        </mat-card-footer>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
    }

    .login-card {
      width: 100%;
      max-width: 400px;
      padding: 20px;
    }

    mat-card-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: 24px;
    }

    mat-card-title {
      font-size: 24px;
      font-weight: 500;
      margin-bottom: 8px;
    }

    mat-card-subtitle {
      color: rgba(0, 0, 0, 0.6);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .full-width {
      width: 100%;
    }

    .error-message {
      padding: 12px;
      background-color: #ffebee;
      border-radius: 4px;
      color: #c62828;
    }

    .login-button {
      height: 48px;
      font-size: 16px;
      margin-top: 8px;
    }

    mat-card-footer {
      text-align: center;
      padding-top: 16px;
      margin-top: 16px;
      border-top: 1px solid rgba(0, 0, 0, 0.12);
    }

    .footer-text {
      color: rgba(0, 0, 0, 0.6);
      font-size: 12px;
      margin: 0;
    }

    mat-spinner {
      margin: 0 auto;
    }
  `]
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  applications: AvailableApplication[] = [];
  loading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['aubit4gl', Validators.required],
      password: ['', Validators.required],
      program: ['', Validators.required]
    });
  }

  async ngOnInit(): Promise<void> {
    console.log('[LoginComponent] Initializing...');
    
    try {
      // Load available applications
      this.applications = await this.authService.loadAvailableApplications();
      
      // Set default application if available
      if (this.applications.length > 0) {
        this.loginForm.patchValue({
          program: this.applications[0].name
        });
      }
    } catch (error: any) {
      console.error('[LoginComponent] Failed to load applications:', error);
      this.errorMessage = 'Failed to load applications. Please check server connection.';
    }
  }

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { username, password, program } = this.loginForm.value;

    try {
      console.log('[LoginComponent] Attempting login...');
      
      const success = await this.authService.login(username, password, program);

      if (success) {
        console.log('[LoginComponent] Login successful, navigating to workspace...');
        await this.router.navigate(['/workspace']);
      } else {
        this.errorMessage = 'Authentication failed. Please check your credentials and try again.';
      }
    } catch (error: any) {
      console.error('[LoginComponent] Login error:', error);
      this.errorMessage = error.message || 'An unexpected error occurred. Please try again.';
    } finally {
      this.loading = false;
    }
  }
}
