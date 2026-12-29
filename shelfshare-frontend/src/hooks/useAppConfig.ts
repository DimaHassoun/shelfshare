import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../Store/hooks.ts";
import { loadConfig, selectConfig } from "../Store/sliceConfig.ts";

/** The server configuration, loaded when first needed (and again after the store is reset). */
export default function useAppConfig() {
  const dispatch = useAppDispatch();
  const config = useAppSelector(selectConfig);
  useEffect(() => {
    if (config.status === "idle") void dispatch(loadConfig());
  }, [config.status, dispatch]);
  return config;
}