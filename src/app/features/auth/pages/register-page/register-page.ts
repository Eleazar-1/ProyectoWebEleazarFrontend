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

  // Flujo en dos pasos: 'datos' (rellenar el formulario) -> 'codigo' (verificar el correo).
  protected readonly paso = signal<'datos' | 'codigo'>('datos');
  protected readonly enviandoCodigo = signal(false);
  protected readonly codigoError = signal('');
  // Correo al que se ha enviado el código (para mostrarlo en el paso de verificación).
  protected readonly emailDestino = signal('');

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
      codigo: this.fb.control('', [Validators.required, Validators.pattern(/^\d{6}$/)]),
      terms: this.fb.control(true, [Validators.requiredTrue]),
    },
    { validators: passwordsMatchValidator },
  );

  protected toggleShowPassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  /**
   * Paso 1: valida los datos del formulario (todo menos el código) y pide al
   * backend que envíe el código al correo. Si va bien, pasa al paso de verificación.
   */
  protected enviarCodigo(): void {
    this.error.set('');
    this.codigoError.set('');

    const c = this.form.controls;
    const datosInvalidos =
      c.name.invalid || c.email.invalid || c.password.invalid ||
      c.passwordConfirm.invalid || c.terms.invalid || !!this.form.errors?.['passwordsMismatch'];

    if (datosInvalidos) {
      c.name.markAsTouched();
      c.email.markAsTouched();
      c.password.markAsTouched();
      c.passwordConfirm.markAsTouched();
      c.terms.markAsTouched();
      if (this.form.errors?.['passwordsMismatch']) {
        this.error.set('Las contraseñas no coinciden.');
      } else {
        this.error.set('Revisa el formulario: nombre, correo válido, contraseña de 4+ caracteres repetida y aceptar los términos.');
      }
      return;
    }

    const email = c.email.value.trim();
    this.enviandoCodigo.set(true);

    this.authApi.solicitarCodigo(email).subscribe({
      next: () => {
        this.enviandoCodigo.set(false);
        this.emailDestino.set(email);
        this.paso.set('codigo');
      },
      error: (err: HttpErrorResponse) => {
        this.enviandoCodigo.set(false);
        this.error.set(mensajeDeErrorCodigo(err));
      },
    });
  }

  /** Reenvía el código al mismo correo (en el paso de verificación). */
  protected reenviarCodigo(): void {
    this.codigoError.set('');
    const email = this.emailDestino();
    if (!email) {
      return;
    }
    this.enviandoCodigo.set(true);
    this.authApi.solicitarCodigo(email).subscribe({
      next: () => this.enviandoCodigo.set(false),
      error: (err: HttpErrorResponse) => {
        this.enviandoCodigo.set(false);
        this.codigoError.set(mensajeDeErrorCodigo(err));
      },
    });
  }

  /** Vuelve al paso de datos para corregir el correo u otros campos. */
  protected volver(): void {
    this.error.set('');
    this.codigoError.set('');
    this.form.controls.codigo.reset('');
    this.paso.set('datos');
  }

  /** Paso 2: verifica el código y crea la cuenta. */
  protected submit(): void {
    this.error.set('');
    this.codigoError.set('');

    if (this.form.controls.codigo.invalid) {
      this.form.controls.codigo.markAsTouched();
      this.codigoError.set('Escribe el código de 6 dígitos que te enviamos al correo.');
      return;
    }

    const { name, email, password, codigo } = this.form.getRawValue();
    this.loading.set(true);

    this.authApi.register(name.trim(), email.trim(), password, codigo.trim()).subscribe({
      next: () => {
        // Registro correcto: le mandamos al login para que inicie sesión.
        this.router.navigate(['/login'], { queryParams: { registered: '1' } });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        // El 400 es un problema del propio código; se muestra junto al campo.
        if (err.status === 400) {
          this.codigoError.set(mensajeDeError(err));
        } else {
          this.error.set(mensajeDeError(err));
        }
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
      return 'El código de verificación no es correcto o ha caducado. Revisa el código o solicita uno nuevo.';
    case 409:
      return 'Ese correo ya está registrado. Prueba a iniciar sesión.';
    default:
      return 'No hemos podido crear tu cuenta. Inténtalo de nuevo más tarde.';
  }
}

/** Traduce el error HTTP al solicitar el código de verificación. */
function mensajeDeErrorCodigo(err: HttpErrorResponse): string {
  switch (err.status) {
    case 0:
      return 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.';
    case 400:
      // El backend responde 400 cuando ya existe una cuenta con ese correo.
      return typeof err.error === 'string' && err.error
        ? err.error
        : 'Ese correo ya está registrado. Prueba a iniciar sesión.';
    default:
      return 'No hemos podido enviar el código. Inténtalo de nuevo más tarde.';
  }
}
