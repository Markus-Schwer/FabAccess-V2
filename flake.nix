{
  description = "A very basic flake";

  inputs = {
    nixpkgs.url = "https://channels.nixos.org/nixpkgs-unstable/nixexprs.tar.zst";
  };

  outputs = inputs: {
    devShells = builtins.mapAttrs (system: pkgs: {
      default = pkgs.mkShell {
        nativeBuildInputs = [
          pkgs.nodejs_24
          pkgs.pnpm
          pkgs.gnused
          pkgs.sqlite
          pkgs.mailpit
        ];
      };
    }) inputs.nixpkgs.legacyPackages;
  };
}
