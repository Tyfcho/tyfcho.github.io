# Physical I/O buttons

## Physical I/O buttons and groups

Standalone buttons are independent world entities with a stable ID, channel, display name, shape, orientation, location and optional group.

```
/tcl io create <id> <channel> <FLAT|STANDING> <orientation>
/tcl io move <id>
/tcl io configure <id> <FLAT|STANDING> <orientation>
/tcl io rename <id> <displayname>
/tcl io mode <id> <standalone|panel|pane>
/tcl io group <id> <group>
/tcl io list
/tcl io delete <id>
```

The create command uses the player's current block position; move commands use the player's exact feet position. I/O placement is `standalone`, `panel` or `pane`. Placement is independent of group membership and does not select pulse behavior. `single` remains accepted as a legacy alias for `standalone`. Orientations are `N`, `NE`, `E`, `SE`, `S`, `SW`, `W` and `NW` (full cardinal names are accepted). `FLAT` lies on the floor; `STANDING` faces the selected direction.

Change an I/O point between an interactive user input and a read-only sensor:

```
/tcl io type <id> <USER_INPUT|SENSOR>
```

Existing I/O definitions without an explicit type are loaded as `USER_INPUT`, preserving their current behavior. Sensors display their channel state but cannot be clicked.

Group panes:

```
/tcl group pane move <group> [orientation]
/tcl group pane move <group> <orientation> center
/tcl group pane move <group> <orientation> <x> <y> <z>
/tcl group pane orientation <group> <orientation>
/tcl group pane columns <group> <columns>
/tcl io mode <id> pane
```

A pane is a vertical group display. Assign I/O points to the group, place its pane, then set the desired points to `pane` mode. The move position is the horizontal center of the pane's bottom edge; orientation determines which way its front faces. The pane backing and button anchors use one shared local coordinate frame and heading transform, following the same transform-first placement approach as the panels. Set its physical width and height in blocks with one decimal place (minimum 1.5 × 1.5, maximum 32 × 32). Buttons are spaced at half-block intervals, centered in each row, and wrap to the next row when the available width is filled. The legacy `columns` command remains available and adjusts the width using half-block column spacing. The pane uses the same eight compass orientations as panels and standalone I/O.

Groups:

```
/tcl group create <id>
/tcl group list
/tcl group delete <id> keep
/tcl group delete <id> delete-buttons
```

Deleting a group with `keep` unassigns its buttons. `delete-buttons` also deletes assigned buttons. Newly created buttons start in `single` mode. Assign an I/O point to a group independently of its placement: `/tcl io group <button-id> <group>`. Then choose `panel`, `standalone` or `pane` placement.


Pane movement uses the same command variants as panel movement. Without an orientation, an existing pane keeps its current facing; a newly placed pane derives its initial facing from the player's yaw. The `center` variant aligns the pane's bottom-edge centre with the player's X/Z position. The coordinate variant accepts decimal X/Y/Z values in the player's current world; the pane base is the centre of its bottom edge.
