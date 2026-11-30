// ==========================================================================
// SERVICIO HTTP: ApiService
// Maneja toda la comunicación con el backend de Google Apps Script.
// Dependencias: http, dart:convert, dart:io
// ==========================================================================

import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import '../models/pionero.dart';

// --------------------------------------------------------------------------
// CONFIGURACIÓN — Reemplaza con tu URL de despliegue de Google Apps Script
// --------------------------------------------------------------------------
const String kBaseUrl =
    'https://script.google.com/macros/s/TU_DEPLOYMENT_ID_AQUI/exec';

// Timeout para todas las peticiones HTTP
const Duration kHttpTimeout = Duration(seconds: 30);

// --------------------------------------------------------------------------
// EXCEPCIONES PERSONALIZADAS
// --------------------------------------------------------------------------

class ApiException implements Exception {
  final int? statusCode;
  final String message;

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() =>
      'ApiException(${statusCode != null ? "HTTP $statusCode" : "sin código"}): $message';
}

// --------------------------------------------------------------------------
// CLASE PRINCIPAL: ApiService
// --------------------------------------------------------------------------

class ApiService {
  final http.Client _client;

  // Permite inyectar un cliente HTTP mock en pruebas
  ApiService({http.Client? client}) : _client = client ?? http.Client();

  // ========================================================================
  // GET — Obtener lista completa de pioneros
  // ========================================================================

  /// Consulta el backend y retorna la lista de [Pionero].
  /// Lanza [ApiException] si la respuesta no es exitosa.
  Future<List<Pionero>> getPioneros() async {
    final uri = Uri.parse(kBaseUrl).replace(
      queryParameters: {'action': 'getPioneros'},
    );

    try {
      final response = await _client
          .get(uri, headers: _defaultHeaders())
          .timeout(kHttpTimeout);

      return _handleGetResponse(response);
    } on SocketException {
      throw const ApiException('Sin conexión a internet. Verifica tu red.');
    } on TimeoutException {
      throw const ApiException(
          'La solicitud tardó demasiado. Intenta nuevamente.');
    }
  }

  List<Pionero> _handleGetResponse(http.Response response) {
    final body = _parseResponseBody(response);

    if (response.statusCode != 200 || body['status'] == 'error') {
      throw ApiException(
        body['message'] ?? 'Error desconocido en el servidor.',
        statusCode: response.statusCode,
      );
    }

    final rawList = body['data'] as List<dynamic>? ?? [];
    return rawList
        .whereType<Map<String, dynamic>>()
        .map(Pionero.fromJson)
        .toList();
  }

  // ========================================================================
  // POST — Crear o editar un pionero (con imagen opcional en Base64)
  // ========================================================================

  /// Envía los datos de [pionero] al backend.
  /// Si [imagenPath] no es null, lee el archivo, lo codifica a Base64
  /// y lo incluye en el payload.
  ///
  /// Retorna el [Pionero] actualizado con la URL de foto si aplica.
  Future<Pionero> savePionero(
    Pionero pionero, {
    String? imagenPath,
  }) async {
    final uri = Uri.parse(kBaseUrl);

    // Construir payload base
    final payload = pionero.toJson();

    // Adjuntar imagen en Base64 si se proporcionó una ruta local
    if (imagenPath != null && imagenPath.isNotEmpty) {
      final imagenBase64 = await _encodeImageToBase64(imagenPath);
      payload['imagen_base64'] = imagenBase64;
    }

    try {
      final response = await _client
          .post(
            uri,
            headers: _defaultHeaders(),
            body: jsonEncode(payload),
          )
          .timeout(kHttpTimeout);

      return _handlePostResponse(response, pionero);
    } on SocketException {
      throw const ApiException('Sin conexión a internet. Verifica tu red.');
    } on TimeoutException {
      throw const ApiException(
          'La solicitud tardó demasiado. Intenta nuevamente.');
    }
  }

  Pionero _handlePostResponse(http.Response response, Pionero original) {
    final body = _parseResponseBody(response);

    if (response.statusCode != 200 || body['status'] == 'error') {
      throw ApiException(
        body['message'] ?? 'Error al guardar el pionero.',
        statusCode: response.statusCode,
      );
    }

    final data = body['data'] as Map<String, dynamic>? ?? {};
    final fotoUrl = data['foto_url'] as String?;

    // Retorna el pionero actualizado con la nueva URL de foto si existe
    return fotoUrl != null ? original.copyWith(fotoUrl: fotoUrl) : original;
  }

  // ========================================================================
  // HELPERS PRIVADOS
  // ========================================================================

  /// Lee el archivo de imagen desde [path], detecta su tipo MIME
  /// y lo codifica como Data URI Base64.
  Future<String> _encodeImageToBase64(String path) async {
    final file = File(path);
    if (!await file.exists()) {
      throw ApiException('El archivo de imagen no existe: $path');
    }

    final bytes = await file.readAsBytes();
    final base64String = base64Encode(bytes);

    // Detectar MIME type por extensión
    final extension = path.split('.').last.toLowerCase();
    const mimeMap = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
    };
    final mimeType = mimeMap[extension] ?? 'image/jpeg';

    return 'data:$mimeType;base64,$base64String';
  }

  /// Parsea el body de una respuesta HTTP como JSON.
  Map<String, dynamic> _parseResponseBody(http.Response response) {
    try {
      return jsonDecode(response.body) as Map<String, dynamic>;
    } catch (_) {
      throw ApiException(
        'Respuesta del servidor no es JSON válido.',
        statusCode: response.statusCode,
      );
    }
  }

  Map<String, String> _defaultHeaders() => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };

  /// Libera recursos del cliente HTTP cuando ya no se necesita.
  void dispose() => _client.close();
}
