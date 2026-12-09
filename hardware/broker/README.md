# Broker

Runs on the laptop with Bun. The ESP posts its measurements to the laptop as before, and the broker forwards every `POST /api/bin/measurements` with its `Authorization` header and body to the VM at `http://10.61.0.66/api/bin/measurements`, then returns the VM's status to the ESP.

The VM is only reachable over the VPN, so OpenVPN must be on. Without it the broker answers `502` and logs that the VM is unreachable.

```sh
cd broker
bun server.ts
```

It listens on port 3000 on all interfaces; set `PORT` for another port. Build the firmware with plain HTTP to the laptop, for example `API_URL=http://<laptop-ip>:3000`.
