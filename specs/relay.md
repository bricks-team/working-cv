# Relay and GraphQL behavior

## Normalized updates

A mutation returns the affected CV identity and changed fields.
A later query cannot replay an obsolete response from a separate response cache.
The editor keeps its initial document paired with its initial revision during background refresh.

## Request lifetime

Server requests use separate Relay environments. Browser operations use one environment for the current document lifetime.
When Relay cancels an operation, the network layer aborts its pending HTTP request.

## Owner identity

The same CV ID resolves to matching identity fields through `viewer` and `node(id)`.
Another owner or an anonymous caller cannot refetch private data by that ID.
Username and language changes update the same viewer record used by queries.
MCP keeps its language-tool result name through a GraphQL alias.

See [Relay](../docs/relay.md) for query ownership, pagination scope, and atomic document decisions.
