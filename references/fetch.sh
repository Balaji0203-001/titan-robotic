set -eu
git clone --no-checkout https://github.com/Pedro-Pathing/PedroPathing.git references/PedroPathing
git -C references/PedroPathing checkout --detach 3672fe83b02b1b71719cca170758aabb4864144e
git clone --no-checkout https://github.com/Pedro-Pathing/Visualizer.git references/Visualizer
git -C references/Visualizer checkout --detach 4115cae8fb39ce559dcb13322fb4f0d0dad73b8f
git clone --no-checkout https://github.com/Pedro-Pathing/Docs.git references/Docs
git -C references/Docs checkout --detach c7493a314f720748530fa0da24d3438762dbdc1a
git clone --no-checkout https://github.com/Pedro-Pathing/Telemetry.git references/Telemetry
git -C references/Telemetry checkout --detach b593e4b3e5c9fd96e662d9bd674d46387070e79f
git clone --no-checkout https://github.com/Pedro-Pathing/Panels.git references/Panels
git -C references/Panels checkout --detach b4b552287f9fbb309cd3e593139d27cf055f43a7
git clone --no-checkout https://github.com/Pedro-Pathing/Quickstart.git references/Quickstart
git -C references/Quickstart checkout --detach 81eedc52acc43ea6c90ca948d1db83baf667cbcd
git clone --no-checkout https://github.com/Pedro-Pathing/Ivy.git references/Ivy
git -C references/Ivy checkout --detach 401a4fb369ac1c9cad62a0c9b7f08e64147060da
git clone --no-checkout https://github.com/Pedro-Pathing/Ivy-Docs.git references/Ivy-Docs
git -C references/Ivy-Docs checkout --detach 9f6ea9662e690eed9fc7f6b7e6d4618ac8f2638c
git clone --no-checkout https://github.com/Pedro-Pathing/AutoTune.git references/AutoTune
git -C references/AutoTune checkout --detach 60a332bf4423cc3e4a59b8abf2c80bacc986af0e
