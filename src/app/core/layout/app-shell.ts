import { Component, computed, inject, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { TripNavService } from '../trip-nav/trip-nav.service';
import { ThemeService } from '../theme/theme.service';
import { I18nService, IDIOMAS, Idioma } from '../i18n/i18n.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import { UsuarioApiService } from '../../features/auth/data-access/usuario-api.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, ReactiveFormsModule, TranslatePipe],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly usuarioApi = inject(UsuarioApiService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly tripNav = inject(TripNavService);
  protected readonly theme = inject(ThemeService);
  protected readonly i18n = inject(I18nService);

  protected readonly idiomas = IDIOMAS;

  // Desplegable de idioma: botón con la bandera actual + lista plegable.
  protected readonly langOpen = signal(false);
  protected readonly idiomaActual = computed(
    () => this.idiomas.find((l) => l.code === this.i18n.idioma()) ?? this.idiomas[0],
  );
  protected toggleLang(): void {
    this.langOpen.update((abierto) => !abierto);
  }
  protected elegirIdioma(code: Idioma): void {
    this.i18n.setIdioma(code);
    this.langOpen.set(false);
  }
  protected cerrarLang(): void {
    this.langOpen.set(false);
  }

  protected readonly user = this.auth.user;
  protected readonly initials = computed(() =>
    (this.user()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  // Consejo viajero rotatorio (en el idioma actual).
  private readonly consejoIndex = signal(0);
  protected readonly consejo = computed(() => {
    const lista = this.i18n.consejos();
    return lista[this.consejoIndex() % lista.length];
  });
  private consejoId: ReturnType<typeof setInterval> | null = null;

  // Avatares por defecto (emojis).
  protected readonly avatares = ['🧳', '✈️', '🏖️', '🗺️', '🎒', '🏔️', '🚗', '🌍', '⛺', '🚢', '🏝️', '🗽'];

  protected readonly showProfile = signal(false);
  protected readonly savingProfile = signal(false);
  protected readonly profileError = signal('');
  protected readonly profileForm = this.fb.group({
    nombre: this.fb.control('', [Validators.required]),
    avatar: this.fb.control(''),
    password: this.fb.control(''),
    password2: this.fb.control(''),
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.consejoIndex.set(Math.floor(Math.random() * 1000));
      this.consejoId = setInterval(() => this.consejoIndex.update((i) => i + 1), 12000);
    }
  }

  ngOnDestroy(): void {
    if (this.consejoId !== null) {
      clearInterval(this.consejoId);
    }
  }

  protected abrirPerfil(): void {
    this.profileError.set('');
    this.profileForm.reset({
      nombre: this.user()?.name ?? '',
      avatar: this.user()?.avatar ?? '',
      password: '',
      password2: '',
    });
    this.showProfile.set(true);
  }

  protected cerrarPerfil(): void {
    this.showProfile.set(false);
  }

  protected seleccionarAvatar(avatar: string): void {
    this.profileForm.controls.avatar.setValue(avatar);
  }

  protected guardarPerfil(): void {
    this.profileError.set('');
    const email = this.user()?.email;
    if (!email) {
      return;
    }
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.profileError.set('El nombre es obligatorio.');
      return;
    }

    const { nombre, avatar, password, password2 } = this.profileForm.getRawValue();

    // Cambio de contraseña (opcional): solo si se ha escrito una nueva.
    const cambiarPass = password.length > 0 || password2.length > 0;
    if (cambiarPass) {
      if (password.length < 4) {
        this.profileError.set('La nueva contraseña debe tener al menos 4 caracteres.');
        return;
      }
      if (password !== password2) {
        this.profileError.set('Las contraseñas no coinciden.');
        return;
      }
    }

    this.savingProfile.set(true);
    const datos = { nombre: nombre.trim(), email, avatar, ...(cambiarPass ? { password } : {}) };
    this.usuarioApi.actualizar(email, datos).subscribe({
      next: () => {
        this.savingProfile.set(false);
        this.showProfile.set(false);
        this.auth.setSession({ name: nombre.trim(), email, avatar });
      },
      error: (err: HttpErrorResponse) => {
        this.savingProfile.set(false);
        this.profileError.set(
          err.status === 0
            ? 'Servicio no disponible en este momento. Inténtalo de nuevo más tarde.'
            : 'No hemos podido guardar el perfil. Inténtalo de nuevo más tarde.',
        );
      },
    });
  }

  protected logout(): void {
    this.auth.logout();
    // Al cerrar sesión la app vuelve al castellano por defecto.
    this.i18n.reset();
    this.router.navigateByUrl('/login');
  }
}
