# TrainCartsLogic documentation

TrainCartsLogic (TCL) connects attraction controls, logic circuits, physical I/O and operator panels. It can also run configured attraction sequences through playbooks.

Use this documentation in the order below if you are setting up TCL for the first time. If you already have a working server, jump directly to the system you need.

## Start here

1. [Install TCL and learn the core concepts](getting-started.md).
2. [Understand power channels](power.md).
3. [Create logic circuits](circuits.md).
4. [Connect physical buttons and sensors](io.md).
5. [Organize resources into a factory](factories.md).
6. [Build the operator panel](panels.md).

You do not need to configure every feature. A small setup with one factory, one input and one circuit is a good way to learn the basics.

## Documentation by subject

### Logic

- [Power channels](power.md) — shared ON/OFF values used by buttons, panels and circuits.
- [Logic circuits](circuits.md) — formulas, inputs, outputs, conditions and delays.

### World controls and panels

- [Physical I/O](io.md) — create and position buttons and sensors, and organize them into groups.
- [Factories](factories.md) — create and manage attractions and shows.
- [Control panels](panels.md) — configure panel layouts, slabs, slots and synchronization.

### Operation and automation

- [Attraction claims](claims.md) — operator ownership and HAND operation.
- [Input reset rules](resets.md) — reset panel inputs when configured conditions occur.
- [SCADA](scada.md) — operational monitoring.
- [Automatic playbooks](playbooks.md) — configure sequential AUTO operation.
- [Playbook operator guide](playbook-guide.md) — commission, operate and troubleshoot playbooks.

### Reference

- [Permissions](permissions.md) — which server permissions control TCL commands.
- [Diagnostics](diagnostics.md) — health checks and end-to-end tests.
- [Data files](reference/data-files.md) — where TCL stores its configuration.
- [Storage architecture](architecture/attraction-storage.md) — advanced details about resource ownership and migration.

## How the parts fit together

A typical attraction uses this flow:

1. **Factory:** creates the attraction or show that owns its panel and related configuration.
2. **I/O:** defines the physical buttons and sensors in the world.
3. **Channels:** provide shared TRUE/FALSE states for those controls and circuits.
4. **Circuits:** evaluate inputs and formulas, then update output channels.
5. **Panel:** gives operators a visible interface to the configured controls and sensors.
6. **Claims and playbooks:** add operator ownership and optional automatic operation.

A panel slot is a display/control for a channel; it is not a separate copy of the channel's state.

## In-game command help

Use these commands on the server:

```
/tcl help
/tcl help <topic>
```

Use TAB completion to discover valid command paths and arguments. Most configuration commands require the `tcl.admin` permission.

## Project links

- [Source code and releases](https://github.com/Tyfcho/TrainCartsLogic)
- [Open issues and feature requests](https://github.com/Tyfcho/TrainCartsLogic/issues)

## Compatibility

The current documentation targets Java 25 and Paper 26.2. Check the release notes for the exact requirements of the plugin version you install.
