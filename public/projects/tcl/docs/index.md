# TrainCartsLogic

**TrainCartsLogic (TCL)** is a Minecraft server plugin for attraction and show-control systems. It connects physical controls, boolean logic, shared power channels, operator panels and automated attraction workflows.

This documentation is organized as a guided reference. Start with installation, then follow the system areas in the order below.

## 1. Getting started

Install TCL and configure the first attraction.

- [Installation and first steps](getting-started.md)
- [Hosting the documentation](hosting.md)

## 2. Core logic

Understand the logic layer before connecting physical controls.

- [Power channels](power.md) — shared ON/OFF state used across the system.
- [Logic circuits](circuits.md) — inputs, boolean formulas, conditions, delays and outputs.

## 3. Controls and attractions

Connect the logic to the world and organize it around attractions.

- [Physical I/O](io.md) — world buttons, orientation, modes and groups.
- [Factories](factories.md) — attraction and show configuration.
- [Control panels](panels.md) — operator boards, slabs, slots and synchronization.

## 4. Safe operation and automation

Configure operator access and the systems that manage attraction operation.

- [Attraction claims](claims.md) — Safe Zones and exclusive operator ownership.
- [Input reset rules](resets.md) — automatic reset conditions for panel inputs.
- [SCADA](scada.md) — monitoring and operational visibility.
- [Automatic playbooks](playbooks.md) — sequential AUTO steps, actions, transitions and safe states.
- [Playbook operator guide](playbook-guide.md) — operating and troubleshooting playbooks.

## 5. Reference

Use these pages when you need exact technical details.

- [Permissions](permissions.md)
- [Diagnostics](diagnostics.md)
- [Data files](reference/data-files.md)

## 6. Architecture and testing

- [Attraction and I/O storage](architecture/attraction-storage.md)
- [Issue #71 MVP checklist](testing/issue-71-mvp-checklist.md)

## How TCL fits together

A typical attraction setup follows this sequence:

1. **Create a factory** to represent an attraction or show.
2. **Configure its I/O** by creating channels and assigning physical buttons.
3. **Build circuits** that evaluate inputs and drive output channels.
4. **Create a control panel** so operators can monitor sensors and use permitted controls.
5. **Configure claims** to ensure only the active operator can control the attraction.
6. **Add a playbook** when the attraction needs a managed sequence of automatic steps.

You do not need to configure every subsystem at once. Start with a factory, a small circuit and one physical input, then expand the setup.

## In-game help

Use the built-in command reference while playing:

```
/tcl help
/tcl help <page>
```

Available topics include circuits, power, I/O, panels, factories, claims, playbooks, resets, SCADA, testing and permissions. Use TAB completion to discover available command paths and arguments.

## Project links

- [GitHub repository](https://github.com/Tyfcho/TrainCartsLogic)
- [Open issues](https://github.com/Tyfcho/TrainCartsLogic/issues)
- [Report a bug or request a feature](https://github.com/Tyfcho/TrainCartsLogic/issues/new/choose)

## Compatibility

The current project documentation targets Java 25 and Paper 26.2. Check the release notes and repository before updating a production server.
