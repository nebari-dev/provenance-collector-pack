# Provenance Report

**Generated:** 2026-07-09 06:00:00 UTC

**Cluster:** e2e-cluster

**Namespaces:** apps, auth, cache, data, default, monitoring, provenance-system, web

## Summary

| Metric            | Count |
| ----------------- | ----- |
| Unique Images     | 30    |
| Signed            | 19    |
| Verified          | 11    |
| SLSA Provenance   | 14    |
| With SBOM         | 15    |
| Updates Available | 14    |
| Helm Releases     | 3     |

## Container Images

| Image                                           | Namespace         | Workload                                                             | Signed   | SLSA | SBOM      | Update  |
| ----------------------------------------------- | ----------------- | -------------------------------------------------------------------- | -------- | ---- | --------- | ------- |
| `nginx:1.27.0`                                  | web               | Deployment/nginx                                                     | Verified | Yes  | SPDX      | 1.27.3  |
| `redis:7.2.4`                                   | cache             | StatefulSet/redis                                                    | Verified | No   | CYCLONEDX | 7.4.1   |
| `postgres:16.4`                                 | data              | StatefulSet/postgres-primary                                         | Signed   | No   | SPDX      | Current |
| `ghcr.io/nebari-dev/provenance-collector:0.1.0` | provenance-system | CronJob/provenance-collector                                         | Verified | Yes  | SPDX      | Current |
| `busybox:1.36.0`                                | default           | DaemonSet/node-agent-with-a-really-long-workload-name-for-truncation | No       | No   | No        | 1.36.1  |
| `prom/prometheus:v2.53.0`                       | monitoring        | Deployment/prometheus                                                | Verified | Yes  | No        | Current |
| `grafana/grafana:10.4.0`                        | monitoring        | Deployment/grafana                                                   | No       | No   | CYCLONEDX | 10.4.8  |
| `quay.io/keycloak/keycloak:24.0.5`              | auth              | StatefulSet/keycloak                                                 | Verified | Yes  | SPDX      | Current |
| `example.com/unchecked:1.0.0`                   | default           | Deployment/unchecked                                                 | -        | -    | -         | -       |
| `example.com/sig-error:1.0.0`                   | default           | Deployment/sig-error                                                 | No       | No   | No        | Current |
| `traefik/whoami:v1.10.3`                        | web               | Deployment/timeline-sentinel                                         | No       | No   | No        | Current |
| `registry.example.com/team/service-01:1.1.0`    | apps              | Deployment/service-01                                                | Signed   | Yes  | No        | 1.1.1   |
| `registry.example.com/team/service-02:1.2.0`    | apps              | Deployment/service-02                                                | No       | No   | CYCLONEDX | Current |
| `registry.example.com/team/service-03:1.3.0`    | apps              | Deployment/service-03                                                | Verified | Yes  | No        | 1.3.1   |
| `registry.example.com/team/service-04:1.4.0`    | apps              | Deployment/service-04                                                | Signed   | No   | SPDX      | Current |
| `registry.example.com/team/service-05:1.5.0`    | apps              | Deployment/service-05                                                | No       | Yes  | No        | 1.5.1   |
| `registry.example.com/team/service-06:1.6.0`    | apps              | Deployment/service-06                                                | Verified | No   | CYCLONEDX | Current |
| `registry.example.com/team/service-07:1.7.0`    | apps              | Deployment/service-07                                                | Signed   | Yes  | No        | 1.7.1   |
| `registry.example.com/team/service-08:1.8.0`    | apps              | Deployment/service-08                                                | No       | No   | SPDX      | Current |
| `registry.example.com/team/service-09:1.9.0`    | apps              | Deployment/service-09                                                | Verified | Yes  | No        | 1.9.1   |
| `registry.example.com/team/service-10:1.10.0`   | apps              | Deployment/service-10                                                | Signed   | No   | CYCLONEDX | Current |
| `registry.example.com/team/service-11:1.11.0`   | apps              | Deployment/service-11                                                | No       | Yes  | No        | 1.11.1  |
| `registry.example.com/team/service-12:1.12.0`   | apps              | Deployment/service-12                                                | Verified | No   | SPDX      | Current |
| `registry.example.com/team/service-13:1.13.0`   | apps              | Deployment/service-13                                                | Signed   | Yes  | No        | 1.13.1  |
| `registry.example.com/team/service-14:1.14.0`   | apps              | Deployment/service-14                                                | No       | No   | CYCLONEDX | Current |
| `registry.example.com/team/service-15:1.15.0`   | apps              | Deployment/service-15                                                | Verified | Yes  | No        | 1.15.1  |
| `registry.example.com/team/service-16:1.16.0`   | apps              | Deployment/service-16                                                | Signed   | No   | SPDX      | Current |
| `registry.example.com/team/service-17:1.17.0`   | apps              | Deployment/service-17                                                | No       | Yes  | No        | 1.17.1  |
| `registry.example.com/team/service-18:1.18.0`   | apps              | Deployment/service-18                                                | Verified | No   | CYCLONEDX | Current |
| `registry.example.com/team/service-19:1.19.0`   | apps              | Deployment/service-19                                                | Signed   | Yes  | No        | 1.19.1  |

## Helm Releases

| Release       | Namespace  | Chart                 | Version | App Version | Status          |
| ------------- | ---------- | --------------------- | ------- | ----------- | --------------- |
| ingress-nginx | web        | ingress-nginx         | 4.8.0   | 1.9.4       | deployed        |
| prometheus    | monitoring | kube-prometheus-stack | 58.0.0  | 0.73.0      | deployed        |
| keycloak      | auth       | keycloakx             | 2.3.0   | 24.0.5      | pending-upgrade |
