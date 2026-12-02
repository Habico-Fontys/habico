# Habico hardware

This will be the folder where all hardware related code and assets will live.

## Structure

- case/
  - Contains the 3D model files for the case of the Habico device.
- test-load-cell/
  - Contains prototype code for testing connection of load cell to microcontroller
- firmware/
  - Contains the firmware code for the Habico device, including microcontroller code and any necessary libraries.

## Building the firmware

The Wi-Fi credentials and API settings are compiled in, so pass them as environment variables:

```sh
cd firmware
export API_URL=https://habico.example.nl DEVICE_ID=habico-01 DEVICE_TOKEN=... WIFI_SSID=... WIFI_PASSWORD=...
cargo run --release
```

Every second the firmware sends `POST $API_URL/api/bin/measurements` with `Authorization: Bearer $DEVICE_TOKEN` and a JSON body as shown in `docs/firmware-class-diagram.puml`. TLS uses embedded-tls, which needs a server with TLS 1.3 and `TLS_AES_128_GCM_SHA256`, and doesn't verify the server certificate.
