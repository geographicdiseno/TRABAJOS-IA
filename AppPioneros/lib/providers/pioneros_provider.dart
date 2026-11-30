// ==========================================================================
// PROVIDER: pionerosProvider
// Gestión de estado global de la lista de pioneros usando Riverpod.
// Dependencias: flutter_riverpod, riverpod_annotation (opcional)
//
// Instalar en pubspec.yaml:
//   flutter_riverpod: ^2.5.1
//   riverpod: ^2.5.1
// ==========================================================================

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/pionero.dart';
import '../services/api_service.dart';

// --------------------------------------------------------------------------
// PROVIDER DE INFRAESTRUCTURA: ApiService singleton
// --------------------------------------------------------------------------

/// Provee una instancia única de [ApiService] para toda la app.
/// Se puede sobreescribir en tests con un mock.
final apiServiceProvider = Provider<ApiService>((ref) {
  final service = ApiService();
  // Liberar recursos cuando el provider se destruya
  ref.onDispose(service.dispose);
  return service;
});

// --------------------------------------------------------------------------
// ESTADO: PionerosState
// Encapsula la lista de pioneros + metadatos de UI
// --------------------------------------------------------------------------

/// Estado inmutable que representa la pantalla de lista de pioneros.
class PionerosState {
  final List<Pionero> pioneros;
  final bool isLoading;
  final String? errorMessage;

  /// Flag para saber si hay una operación POST en curso (save/edit).
  final bool isSaving;

  const PionerosState({
    this.pioneros = const [],
    this.isLoading = false,
    this.errorMessage,
    this.isSaving = false,
  });

  PionerosState copyWith({
    List<Pionero>? pioneros,
    bool? isLoading,
    String? errorMessage,
    bool? isSaving,
    bool clearError = false,
  }) {
    return PionerosState(
      pioneros: pioneros ?? this.pioneros,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      isSaving: isSaving ?? this.isSaving,
    );
  }

  /// Estado inicial vacío con carga en progreso
  factory PionerosState.loading() =>
      const PionerosState(isLoading: true);

  /// Estado con error, manteniendo la lista previa si existe
  factory PionerosState.error(String message, List<Pionero> current) =>
      PionerosState(pioneros: current, errorMessage: message);

  bool get isEmpty => pioneros.isEmpty;
  bool get hasError => errorMessage != null;
  int get total => pioneros.length;
}

// --------------------------------------------------------------------------
// NOTIFIER: PionerosNotifier
// Contiene toda la lógica de negocio para gestionar la lista de pioneros.
// --------------------------------------------------------------------------

class PionerosNotifier extends StateNotifier<PionerosState> {
  final ApiService _apiService;

  PionerosNotifier(this._apiService) : super(PionerosState.loading()) {
    // Cargar automáticamente al inicializar
    _fetchPioneros();
  }

  // ========================================================================
  // CARGA INICIAL / REFRESH
  // ========================================================================

  /// Recarga la lista completa desde el backend.
  /// Llamar en pull-to-refresh o al navegar a la pantalla.
  Future<void> refresh() => _fetchPioneros();

  Future<void> _fetchPioneros() async {
    // Mantener la lista previa visible mientras se recarga (no mostrar vacío)
    state = state.copyWith(isLoading: true, clearError: true);

    try {
      final pioneros = await _apiService.getPioneros();
      state = PionerosState(pioneros: pioneros);
    } on ApiException catch (e) {
      state = PionerosState.error(e.message, state.pioneros);
    } catch (e) {
      state = PionerosState.error(
        'Error inesperado: ${e.toString()}',
        state.pioneros,
      );
    }
  }

  // ========================================================================
  // GUARDAR / EDITAR PIONERO (con Optimistic Update)
  // ========================================================================

  /// Guarda o actualiza un [Pionero] con actualización optimista:
  ///
  /// 1. Aplica el cambio de inmediato en la UI (Optimistic Update).
  /// 2. Lanza el POST al backend en paralelo.
  /// 3. Si el backend devuelve una URL de foto actualizada, la aplica.
  /// 4. Si falla, revierte el estado al original y muestra el error.
  ///
  /// [imagenPath]: ruta local del archivo de imagen seleccionado por el usuario
  /// (null si no cambió la foto).
  Future<bool> savePionero(
    Pionero pionero, {
    String? imagenPath,
  }) async {
    // ── Snapshot del estado previo para posible rollback ──
    final estadoPrevio = state.pioneros;

    // ── 1. OPTIMISTIC UPDATE: aplicar en la UI inmediatamente ──
    final listaOptimista = _upsertPionero(estadoPrevio, pionero);
    state = state.copyWith(
      pioneros: listaOptimista,
      isSaving: true,
      clearError: true,
    );

    try {
      // ── 2. POST al backend ──
      final pioneroActualizado = await _apiService.savePionero(
        pionero,
        imagenPath: imagenPath,
      );

      // ── 3. Aplicar la URL de foto real que devolvió el backend ──
      final listaFinal = _upsertPionero(state.pioneros, pioneroActualizado);
      state = state.copyWith(pioneros: listaFinal, isSaving: false);

      return true; // éxito
    } on ApiException catch (e) {
      // ── 4. ROLLBACK: restaurar estado previo y mostrar error ──
      state = PionerosState.error(e.message, estadoPrevio)
          .copyWith(isSaving: false);
      return false;
    } catch (e) {
      state = PionerosState.error(
        'Error al guardar: ${e.toString()}',
        estadoPrevio,
      ).copyWith(isSaving: false);
      return false;
    }
  }

  // ========================================================================
  // BÚSQUEDA Y FILTROS (helpers para la UI)
  // ========================================================================

  /// Retorna pioneros filtrados por [query] (nombre o RUT).
  List<Pionero> search(String query) {
    if (query.trim().isEmpty) return state.pioneros;
    final q = query.toLowerCase();
    return state.pioneros
        .where((p) =>
            p.nombre.toLowerCase().contains(q) ||
            p.rut.toLowerCase().contains(q))
        .toList();
  }

  /// Retorna pioneros de una [comunidad] específica.
  List<Pionero> filterByComunidad(String comunidad) {
    return state.pioneros
        .where((p) => p.comunidad == comunidad)
        .toList();
  }

  /// Retorna la lista ordenada por nombre ascendente.
  List<Pionero> get sortedByNombre {
    final lista = [...state.pioneros];
    lista.sort((a, b) => a.nombre.compareTo(b.nombre));
    return lista;
  }

  // ========================================================================
  // HELPERS PRIVADOS
  // ========================================================================

  /// Inserta un [Pionero] nuevo en la lista o reemplaza al existente con el mismo RUT.
  List<Pionero> _upsertPionero(List<Pionero> lista, Pionero pionero) {
    final idx = lista.indexWhere((p) => p.rut == pionero.rut);
    if (idx == -1) {
      // Nuevo pionero → agregar al inicio de la lista
      return [pionero, ...lista];
    } else {
      // Pionero existente → reemplazar en su posición (preserva orden)
      return [
        for (int i = 0; i < lista.length; i++)
          if (i == idx) pionero else lista[i],
      ];
    }
  }
}

// --------------------------------------------------------------------------
// PROVIDER EXPUESTO: para consumir en los Widgets
// --------------------------------------------------------------------------

/// Provider principal de la lista de pioneros.
///
/// Uso en un widget:
/// ```dart
/// final state = ref.watch(pionerosProvider);
/// ref.read(pionerosProvider.notifier).refresh();
/// ```
final pionerosProvider =
    StateNotifierProvider<PionerosNotifier, PionerosState>((ref) {
  final apiService = ref.watch(apiServiceProvider);
  return PionerosNotifier(apiService);
});

// --------------------------------------------------------------------------
// PROVIDERS DERIVADOS (selectors — evitan rebuilds innecesarios)
// --------------------------------------------------------------------------

/// Lista de pioneros (solo rebuilds cuando la lista cambia).
final pionerosListProvider = Provider<List<Pionero>>((ref) {
  return ref.watch(pionerosProvider).pioneros;
});

/// Estado de carga inicial.
final pionerosIsLoadingProvider = Provider<bool>((ref) {
  return ref.watch(pionerosProvider).isLoading;
});

/// Mensaje de error actual (null si no hay error).
final pionerosErrorProvider = Provider<String?>((ref) {
  return ref.watch(pionerosProvider).errorMessage;
});

/// Indica si hay un guardado en curso (para deshabilitar botones).
final pioneroIsSavingProvider = Provider<bool>((ref) {
  return ref.watch(pionerosProvider).isSaving;
});

/// Busca un pionero por RUT. Retorna null si no existe.
final pioneroByRutProvider =
    Provider.family<Pionero?, String>((ref, rut) {
  return ref
      .watch(pionerosListProvider)
      .where((p) => p.rut == rut)
      .firstOrNull;
});
