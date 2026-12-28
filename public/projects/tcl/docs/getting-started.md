# Getting started

## Requirements and installation

Runtime/build requirements:

- Java 25
- Paper 26.2
- Train_Carts, BKCommonLib and TCCoasters compatible with the target server
- Gradle 9.x for building from source

Build from the project root with `./gradlew build` (Windows: `gradlew.bat build`). The plugin JAR is written to `build/libs/`. Use `./gradlew build -PnoBump` to skip the automatic trailing version increment for one build.

Install the JAR in the server's `plugins/` directory and start the server. TCL requires its dependencies to be enabled; it disables itself if TrainCarts or the TCCoasters hook cannot be initialized.

## Core concepts

- **Power channel:** a shared boolean state. Circuits, buttons and panels can read or change the same channel.
- **Circuit:** evaluates a boolean formula from named inputs and writes the result to one or more output channels.
- **Physical button:** a world-space button entity that changes a channel.
- **Factory:** an attraction or show containing a control panel, a button group and attached circuits.
- **Panel slot:** a button, sensor lamp or output lamp displayed on a factory panel.
- **Claim:** a temporary exclusive operator lock for an attraction.

All command arguments support context-aware tab completion. Most configuration commands require `tcl.admin`.
