# Habico hardware

This will be the folder where all hardware related code and assets will live.

## Structure

- case/
  - Contains the 3D model files for the case of the Habico device.
- test-load-cell/
  - Contains prototype code for testing connection of load cell to microcontroller
- broker/
  - Bun server for the laptop that forwards the ESP's measurements over the VPN to the VM.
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

## Status light

A common-cathode RGB LED shows the fill level: green when empty, orange at half full, red when full. It keeps its colour while the lid is open and turns off on a sensor error. Connect red, green and blue through a resistor each to GPIO20, GPIO21 and GPIO22, and the cathode to GND.

To check the wiring, build with `cargo run --release --features status-light-test`. The LED then lights GPIO20, GPIO21 and GPIO22 for 2 seconds each in turn and logs which pin is on. With a common-cathode LED the logged pin lights up; with a common-anode LED it is the one that turns off.
