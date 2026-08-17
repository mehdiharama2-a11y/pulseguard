# ADR 001: Redis Streams for asynchronous processing

Status: accepted

Redis Streams provides consumer groups, acknowledgements, replay, and low operational overhead for the MVP. It also supports the caching and worker-health needs already present in the platform. Kafka would offer stronger large-scale retention and partitioning, but would make a local portfolio deployment materially heavier. PostgreSQL remains the durable event source, so the stream is a processing channel rather than the system of record.
