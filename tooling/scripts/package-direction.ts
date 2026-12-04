import { posix } from "node:path";
import {
  BoundaryRule,
  PackageArchitecture,
  PackageLayer,
  PathPart,
  TextSymbol,
} from "@titan/constants";

function testing(name: string): boolean {
  return (
    name === PackageArchitecture.TestAggregation ||
    PackageArchitecture.TestPrefixes.some((prefix) => name.startsWith(prefix))
  );
}

function vendorOwner(dependency: string): readonly string[] | undefined {
  return Object.entries(PackageArchitecture.VendorOwners).find(
    ([name]) => name === dependency,
  )?.[1];
}

export function vendorImportAllowed(owner: string, dependency: string, typeOnly = false): boolean {
  const vendors = vendorOwner(dependency);
  if (vendors === undefined || vendors.includes(owner)) return true;
  return (
    typeOnly &&
    owner === PackageArchitecture.TypeOwner &&
    PackageArchitecture.TypeVendors.some((name) => name === dependency)
  );
}

export function dependencyDirection(
  owner: string,
  dependency: string,
  layer = PackageLayer.Product,
): BoundaryRule | undefined {
  if (layer === PackageLayer.Test || owner === PackageArchitecture.Root) return undefined;
  if (testing(dependency)) return BoundaryRule.TestDirection;
  const typeDependency =
    owner === PackageArchitecture.TypeOwner &&
    PackageArchitecture.TypeVendors.some((name) => name === dependency);
  if (!typeDependency && !vendorImportAllowed(owner, dependency))
    return BoundaryRule.VendorIsolation;
  if (!dependency.startsWith(PackageArchitecture.Scope)) return undefined;
  const allowed = Object.entries(PackageArchitecture.Dependencies).find(
    ([name]) => name === owner,
  )?.[1];
  if (!allowed?.some((name) => name === dependency)) return BoundaryRule.CoreDirection;
  return undefined;
}

export function validPackageIdentity(directory: string, name: string): boolean {
  const named = Object.entries(PackageArchitecture.NamedWorkspaces).find(
    ([owner]) => owner === name,
  );
  if (named) return directory === named[1];
  return (
    name === PackageArchitecture.Scope + posix.basename(directory) &&
    posix.dirname(directory) === PackageArchitecture.ProductDirectory &&
    !testing(name)
  );
}

export function declaredImport(
  name: string,
  dependencies: Readonly<Record<string, string>>,
  typeOnly: boolean,
): boolean {
  if (Object.hasOwn(dependencies, name)) return true;
  const types =
    PackageArchitecture.TypePrefix +
    name
      .replace(PackageArchitecture.ScopeMarker, TextSymbol.Empty)
      .replace(PathPart.Separator, PackageArchitecture.TypeScopeSeparator);
  return typeOnly && Object.hasOwn(dependencies, types);
}
