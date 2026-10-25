# Behavior map

Specs describe current observable contracts. Issues own acceptance results and unfinished work.
The [registry](registry.json) links each clause to implementation and regression evidence.

| Contract                                             | Spec                                            |
| ---------------------------------------------------- | ----------------------------------------------- |
| Persistent navigation and page loading               | [Workspace navigation](workspace-navigation.md) |
| Normalized state, request lifetime, and owner access | [Relay and GraphQL](relay.md)                   |

Run `yarn quality:specs` after changing a spec, clause, or evidence path.
The checker validates bindings and paths. It does not execute tests or establish acceptance.
