// ==========================================================================
// MODELO: Pionero
// Representa a un miembro de la unidad en la hoja "Datos_Pioneros".
// ==========================================================================

class Pionero {
  final String rut;
  final String nombre;
  final String correo;
  final String comunidad;
  final String etapa;

  /// Fecha de nacimiento en formato DD/MM/YYYY (tal como viene de Sheets).
  final String fechaNacimiento;

  final String direccion;
  final double? latitud;
  final double? longitud;
  final String? fotoUrl;

  const Pionero({
    required this.rut,
    required this.nombre,
    required this.correo,
    required this.comunidad,
    required this.etapa,
    required this.fechaNacimiento,
    required this.direccion,
    this.latitud,
    this.longitud,
    this.fotoUrl,
  });

  // --------------------------------------------------------------------------
  // GETTER: Edad calculada dinámicamente desde fechaNacimiento (DD/MM/YYYY)
  // --------------------------------------------------------------------------

  /// Calcula la edad actual del pionero a partir de [fechaNacimiento].
  /// Retorna -1 si el formato de fecha es inválido.
  int get edad {
    try {
      final partes = fechaNacimiento.split('/');
      if (partes.length != 3) return -1;

      final dia = int.parse(partes[0]);
      final mes = int.parse(partes[1]);
      final anio = int.parse(partes[2]);

      final nacimiento = DateTime(anio, mes, dia);
      final hoy = DateTime.now();

      int años = hoy.year - nacimiento.year;

      // Ajustar si el cumpleaños aún no ha ocurrido este año
      final cumpliEsteAño = hoy.month > nacimiento.month ||
          (hoy.month == nacimiento.month && hoy.day >= nacimiento.day);

      if (!cumpliEsteAño) años--;

      return años;
    } catch (_) {
      return -1;
    }
  }

  /// Indica si el pionero es mayor de edad (>= 18).
  bool get esMayorDeEdad => edad >= 18;

  /// Devuelve el año de nacimiento como entero, o null si la fecha es inválida.
  int? get anioDaNacimiento {
    try {
      return int.parse(fechaNacimiento.split('/')[2]);
    } catch (_) {
      return null;
    }
  }

  // --------------------------------------------------------------------------
  // SERIALIZACIÓN: fromJson / toJson
  // Los nombres de clave coinciden con los encabezados de Google Sheets.
  // --------------------------------------------------------------------------

  factory Pionero.fromJson(Map<String, dynamic> json) {
    return Pionero(
      rut: (json['RUT'] ?? json['rut'] ?? '').toString().trim(),
      nombre: (json['Nombre'] ?? json['nombre'] ?? '').toString().trim(),
      correo: (json['Correo'] ?? json['correo'] ?? '').toString().trim(),
      comunidad: (json['Comunidad'] ?? json['comunidad'] ?? '').toString().trim(),
      etapa: (json['Etapa'] ?? json['etapa'] ?? '').toString().trim(),
      fechaNacimiento: (json['FechaNacimiento'] ?? json['fechaNacimiento'] ?? '').toString().trim(),
      direccion: (json['Direccion'] ?? json['direccion'] ?? '').toString().trim(),
      latitud: _parseDouble(json['Latitud'] ?? json['latitud']),
      longitud: _parseDouble(json['Longitud'] ?? json['longitud']),
      fotoUrl: (json['Foto'] ?? json['fotoUrl'])?.toString().trim(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'RUT': rut,
      'Nombre': nombre,
      'Correo': correo,
      'Comunidad': comunidad,
      'Etapa': etapa,
      'FechaNacimiento': fechaNacimiento,
      'Direccion': direccion,
      'Latitud': latitud,
      'Longitud': longitud,
      'Foto': fotoUrl,
    };
  }

  // --------------------------------------------------------------------------
  // copyWith: Para actualizaciones optimistas sin mutar el objeto original
  // --------------------------------------------------------------------------

  Pionero copyWith({
    String? rut,
    String? nombre,
    String? correo,
    String? comunidad,
    String? etapa,
    String? fechaNacimiento,
    String? direccion,
    double? latitud,
    double? longitud,
    String? fotoUrl,
  }) {
    return Pionero(
      rut: rut ?? this.rut,
      nombre: nombre ?? this.nombre,
      correo: correo ?? this.correo,
      comunidad: comunidad ?? this.comunidad,
      etapa: etapa ?? this.etapa,
      fechaNacimiento: fechaNacimiento ?? this.fechaNacimiento,
      direccion: direccion ?? this.direccion,
      latitud: latitud ?? this.latitud,
      longitud: longitud ?? this.longitud,
      fotoUrl: fotoUrl ?? this.fotoUrl,
    );
  }

  // --------------------------------------------------------------------------
  // HELPERS
  // --------------------------------------------------------------------------

  static double? _parseDouble(dynamic value) {
    if (value == null || value.toString().trim().isEmpty) return null;
    return double.tryParse(value.toString().replaceAll(',', '.'));
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) || (other is Pionero && other.rut == rut);

  @override
  int get hashCode => rut.hashCode;

  @override
  String toString() => 'Pionero(rut: $rut, nombre: $nombre, edad: $edad)';
}
