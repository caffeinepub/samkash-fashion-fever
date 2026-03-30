import { useQuery } from "@tanstack/react-query";
import type { BrandInfo, Collection, Product } from "../backend.d";
import { useActor } from "./useActor";

export function useGetBrandInfo() {
  const { actor, isFetching } = useActor();
  return useQuery<BrandInfo>({
    queryKey: ["brandInfo"],
    queryFn: async () => {
      if (!actor) return { tagline: "", coreValues: [], description: "" };
      return actor.getBrandInfo();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCollections() {
  const { actor, isFetching } = useActor();
  return useQuery<Collection[]>({
    queryKey: ["collections"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCollections();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetNewArrivals() {
  const { actor, isFetching } = useActor();
  return useQuery<Product[]>({
    queryKey: ["newArrivals"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getNewArrivals();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetProducts() {
  const { actor, isFetching } = useActor();
  return useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getProducts();
    },
    enabled: !!actor && !isFetching,
  });
}
