import { Component, inject, OnDestroy, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ThemeService } from '../../../../core/theme/theme.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AuthApiService } from '../../data-access/auth-api.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './register-page.html',
  styleUrl: './register-page.scss',
})
export class RegisterPage implements OnDestroy {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);

  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);

  constructor() {
    // La pantalla de registro siempre se muestra en claro.
    this.theme.forzarClaro();
  }

  ngOnDestroy(): void {
    this.theme.restaurarPreferencia();
  }

  protected readonly form = this.fb.group(
    {
      name: this.fb.control('', [Validators.required]),
      email: this.fb.control('', [Validators.required, Validators.email]),
      password: this.fb.control('', [Validators.required, Validators.minLength(4)]),
      passwordConfirm: this.fb.control('', [Validators.required]),
      terms: this.fb.control(true, [Validators.requiredTrue]),
    },
    { validators: passwordsMatchValidator },
  );

  protected toggleShowPassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  /** Crea la cuenta y, si va bien, lleva al login para iniciar sesión. */
  protected submit(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.errors?.['passwordsMismatch']) {
        this.error.set('Las contraseñas no coinciden.');
      } else {
        this.error.set('Revisa el formulario: nombre, correo válido, contraseña de 4+ caracteres repetida y aceptar los términos.');
      }
      return;
    }

    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);

    this.authApi.register(name.trim(), email.trim(), password).subscribe({
      next: () => {
        // Registro correcto: le mandamos al login para que inicie sesión.
        this.router.navigate(['/login'], { queryParams: { registered: '1' } });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(mensajeDeError(err));
      },
    });
  }
}

/** Valida a nivel de formulario que las dos contraseñas coinciden. */
function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('passwordConfirm')?.value;
  return password === confirm ? null : { passwordsMismatch: true };
}

/** Traduce el error HTTP del backend a un mensaje amable para el usuario. */
function mensajeDeError(err: HttpErrorResponse): string {
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 400:
      return 'Revisa los datos del formulario e inténtalo de nuevo.';
    case 409:
      return 'Ese correo ya está registrado. Prueba a iniciar sesión.';
    default:
      return 'No hemos podido crear tu cuenta. Inténtalo de nuevo más tarde.';
  }
}
