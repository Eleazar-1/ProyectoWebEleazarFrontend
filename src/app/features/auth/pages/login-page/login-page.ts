import { Component, inject, OnDestroy, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeService } from '../../../../core/theme/theme.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AuthApiService } from '../../data-access/auth-api.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage implements OnDestroy {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authApi = inject(AuthApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);

  protected readonly error = signal('');
  protected readonly forgotMessage = signal('');
  protected readonly info = signal('');
  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.group({
    email: this.fb.control('', [Validators.required, Validators.email]),
    password: this.fb.control('', [Validators.required]),
  });

  constructor() {
    // La pantalla de login siempre se muestra en claro.
    this.theme.forzarClaro();
    const route = inject(ActivatedRoute);
    if (route.snapshot.queryParamMap.get('registered') === '1') {
      this.info.set('Cuenta creada correctamente. Inicia sesión para continuar.');
    }
  }

  ngOnDestroy(): void {
    // Al salir del login, volvemos a la preferencia de tema del usuario.
    this.theme.restaurarPreferencia();
  }

  protected toggleShowPassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected submit(): void {
    this.error.set('');
    this.forgotMessage.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Introduce un correo válido y tu contraseña.');
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.info.set('');

    this.authApi.login(email.trim(), password).subscribe({
      next: (user) => {
        this.auth.setSession(user);
        this.router.navigateByUrl('/trips');
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(mensajeDeError(err));
      },
    });
  }

  protected forgotPassword(event: Event): void {
    event.preventDefault();
    this.forgotMessage.set('La recuperación de contraseña estará disponible próximamente.');
  }
}

/** Traduce el error HTTP del backend a un mensaje amable para el usuario. */
function mensajeDeError(err: HttpErrorResponse): string {
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 401:
    case 403:
      return 'Correo o contraseña incorrectos.';
    case 404:
      return 'No existe ninguna cuenta con ese correo.';
    default:
      return 'No hemos podido iniciar sesión. Inténtalo de nuevo más tarde.';
  }
}
