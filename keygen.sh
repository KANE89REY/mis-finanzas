#!/bin/sh
# Crea TU llave de firma. Guárdala bien: sin ella no podrás actualizar la app instalada.
keytool -genkeypair -v -keystore misfinanzas.jks -alias misfinanzas -keyalg RSA -keysize 2048 -validity 10000
echo "Pega esto en el secreto KEYSTORE_B64 de GitHub:"
base64 -w0 misfinanzas.jks 2>/dev/null || base64 -i misfinanzas.jks
echo
