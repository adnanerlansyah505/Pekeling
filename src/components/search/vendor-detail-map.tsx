'use client';

import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { cn } from '@/lib/utils';
import type { Vendor } from '@/lib/demo-vendors';
import { OSM_ATTRIBUTION, OSM_TILE_URL, type MapPoint } from '@/platform/map';

function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function isFinitePoint(point: MapPoint): boolean {
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
}

interface VendorDetailMapProps {
  vendor: Vendor;
  userLocation?: MapPoint;
  className?: string;
}

export function VendorDetailMap({ vendor, userLocation, className }: VendorDetailMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const vendorMarkerRef = useRef<Leaflet.Marker | null>(null);
  const vendorCircleRef = useRef<Leaflet.Circle | null>(null);
  const vendorRibbonRef = useRef<Leaflet.Marker | null>(null);
  const userMarkerRef = useRef<Leaflet.Marker | null>(null);
  const initialCoordsRef = useRef(vendor.coordinates);
  const initialUserRef = useRef(userLocation);

  useEffect(() => {
    let disposed = false;
    const coords = initialCoordsRef.current;
    if (!coords) return;

    void import('leaflet').then((L) => {
      const container = containerRef.current;
      if (disposed || !container) return;

      const initialUser = initialUserRef.current;
      const center: MapPoint = initialUser && isFinitePoint(initialUser)
        ? {
            latitude: (coords.latitude + initialUser.latitude) / 2,
            longitude: (coords.longitude + initialUser.longitude) / 2,
          }
        : coords;

      if (!isFinitePoint(center)) return;

      const map = L.map(container, {
        center: [center.latitude, center.longitude],
        zoom: 15,
        zoomControl: false,
        dragging: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        boxZoom: true,
        keyboard: true,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(map);
      L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map);

      const pin = tokenColor('--map-pin');

      vendorCircleRef.current = L.circle([coords.latitude, coords.longitude], {
        radius: 80,
        color: pin,
        fillColor: pin,
        fillOpacity: 0.12,
        weight: 2,
      }).addTo(map);

      vendorMarkerRef.current = L.marker([coords.latitude, coords.longitude], {
        icon: L.divIcon({
          className: 'vendor-map-pin-icon',
          html: String(vendor.number),
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
        zIndexOffset: 100,
      }).addTo(map);

      vendorRibbonRef.current = L.marker([coords.latitude, coords.longitude], {
        pane: 'tooltipPane',
        interactive: false,
        keyboard: false,
        zIndexOffset: 500,
        icon: L.divIcon({
          className: 'vendor-map-ribbon vendor-map-ribbon-1',
          html: `<span>${vendor.number} - ${vendor.name}</span>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      }).addTo(map);

      if (initialUser && isFinitePoint(initialUser)) {
        map.createPane('vendorUserPane').style.zIndex = '700';
        userMarkerRef.current = L.marker([initialUser.latitude, initialUser.longitude], {
          pane: 'vendorUserPane',
          icon: L.divIcon({
            className: 'vendor-map-user-icon',
            html: '',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
          zIndexOffset: 1000,
        }).addTo(map);

        const bounds = L.latLngBounds([
          [coords.latitude, coords.longitude],
          [initialUser.latitude, initialUser.longitude],
        ]);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
      }

      mapRef.current = map;

      const observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(container);
    });

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      vendorMarkerRef.current = null;
      vendorCircleRef.current = null;
      vendorRibbonRef.current = null;
      userMarkerRef.current = null;
    };
    // Intentionally initialize once; live updates move markers in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vendorLat = vendor.coordinates?.latitude;
  const vendorLng = vendor.coordinates?.longitude;
  useEffect(() => {
    if (typeof vendorLat !== 'number' || typeof vendorLng !== 'number') return;
    const coords = { latitude: vendorLat, longitude: vendorLng };
    if (!isFinitePoint(coords)) return;
    const latLng: [number, number] = [coords.latitude, coords.longitude];
    vendorMarkerRef.current?.setLatLng(latLng);
    vendorCircleRef.current?.setLatLng(latLng);
    vendorRibbonRef.current?.setLatLng(latLng);
  }, [vendorLat, vendorLng]);

  const userLat = userLocation?.latitude;
  const userLng = userLocation?.longitude;
  useEffect(() => {
    if (typeof userLat !== 'number' || typeof userLng !== 'number') return;
    const point = { latitude: userLat, longitude: userLng };
    if (!isFinitePoint(point)) return;
    userMarkerRef.current?.setLatLng([point.latitude, point.longitude]);
  }, [userLat, userLng]);

  return (
    <div
      ref={containerRef}
      className={cn('bg-map-bg relative h-full w-full overflow-hidden rounded-[24px]', className)}
      role="application"
      aria-label={`Peta lokasi ${vendor.name}`}
    />
  );
}
