import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchPrices,
  bulkSavePrices,
  deletePrice,
  upsertPrice,
  invalidatePriceCache,
  getDefaultPrices,
} from "@/lib/prices";

export const usePrices = () => {
  return useQuery({
    queryKey: ["experience-prices"],
    queryFn: fetchPrices,
    staleTime: 5 * 60 * 1000,
    placeholderData: getDefaultPrices,
  });
};

export const useBulkSavePrices = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bulkSavePrices,
    onSuccess: () => {
      invalidatePriceCache();
      queryClient.invalidateQueries({ queryKey: ["experience-prices"] });
    },
  });
};

export const useUpsertPrice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      chainKey,
      screenType,
      price,
    }: {
      chainKey: string;
      screenType: string;
      price: number;
    }) => upsertPrice(chainKey, screenType, price),
    onSuccess: () => {
      invalidatePriceCache();
      queryClient.invalidateQueries({ queryKey: ["experience-prices"] });
    },
  });
};

export const useDeletePrice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      chainKey,
      screenType,
    }: {
      chainKey: string;
      screenType: string;
    }) => deletePrice(chainKey, screenType),
    onSuccess: () => {
      invalidatePriceCache();
      queryClient.invalidateQueries({ queryKey: ["experience-prices"] });
    },
  });
};