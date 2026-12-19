'use client';

import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AREA_PIN_ZOOM,
  AREA_PICKER_ZOOM,
  distanceMeters,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  type MapPoint,
} from '@/platform/map';

interface AreaMapProps {
  point: MapPoint;
  radiusMeters: number;
  onChange: (point: MapPoint) => void;
  devicePoint?: MapPoint | null;
  deviceAccuracyM?: number | null;
  initialZoom?: number;
}

/** Colours are read from the design tokens, never written in this component. */
function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function AreaMap({ point, radiusMeters, onChange, devicePoint, deviceAccuracyM, initialZoom }: AreaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const markerRef = useRef<Leaflet.Marker | null>(null);
  const circleRef = useRef<Leaflet.Circle | null>(null);
  const deviceMarkerRef = useRef<Leaflet.CircleMarker | null>(null);
  const deviceAccuracyRef = useRef<Leaflet.Circle | null>(null);
  const { latitude, longitude } = point;
  const pointRef = useRef(point);
  const radiusRef = useRef(radiusMeters);
  const onChangeRef = useRef(onChange);
  const initialZoomRef = useRef(initialZoom);
  pointRef.current = point;
  radiusRef.current = radiusMeters;
  onChangeRef.current = onChange;

  useEffect(() => {
    let disposed = false;

    // Leaflet touches `window` at import time, so keep it client-only.
    void import('leaflet').then((L) => {
      const container = containerRef.current;
      if (disposed || !container) return;

      const initial = pointRef.current;
      const map = L.map(container, {
        center: [initial.latitude, initial.longitude],
        zoom: initialZoomRef.current ?? AREA_PICKER_ZOOM,
        zoomSnap: 0.25,
        attributionControl: false,
      });
      L.control.attribution({ prefix: false }).addTo(map);
      L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map);

      const marker = L.marker([initial.latitude, initial.longitude], {
        draggable: true,
        icon: L.divIcon({ className: 'area-map-pin', iconSize: [20, 20], iconAnchor: [10, 10] }),
      }).addTo(map);

      const color = tokenColor('--map-pin');
      const circle = L.circle([initial.latitude, initial.longitude], {
        radius: radiusRef.current,
        color,
        fillColor: color,
        fillOpacity: 0.2,
        weight: 2,
      }).addTo(map);

      marker.on('dragend', () => {
        const latLng = marker.getLatLng();
        onChangeRef.current({ latitude: latLng.lat, longitude: latLng.lng });
      });

      map.on('click', (event: Leaflet.LeafletMouseEvent) => {
        marker.setLatLng(event.latlng);
        onChangeRef.current({ latitude: event.latlng.lat, longitude: event.latlng.lng });
      });

      mapRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;
    });

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
      deviceMarkerRef.current = null;
      deviceAccuracyRef.current = null;
    };
  }, []);

  useEffect(() => {
    markerRef.current?.setLatLng([latitude, longitude]);
    circleRef.current?.setLatLng([latitude, longitude]);

    const map = mapRef.current;
    if (!map) return;

    const center = map.getCenter();
    if (
      distanceMeters({ latitude: center.lat, longitude: center.lng }, { latitude, longitude }) >
      500
    ) {
      map.flyTo([latitude, longitude], AREA_PIN_ZOOM, { duration: 0.8 });
    }
  }, [latitude, longitude]);

  useEffect(() => {
    circleRef.current?.setRadius(radiusMeters);
  }, [radiusMeters]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    void import('leaflet').then((L) => {
      if (mapRef.current !== map) return;

      if (!devicePoint) {
        deviceMarkerRef.current?.remove();
        deviceMarkerRef.current = null;
        deviceAccuracyRef.current?.remove();
        deviceAccuracyRef.current = null;
        return;
      }

      const latLng: [number, number] = [devicePoint.latitude, devicePoint.longitude];
      const dotColor = tokenColor('--map-user');
      const stroke = tokenColor('--background');

      if (!deviceMarkerRef.current) {
        deviceMarkerRef.current = L.circleMarker(latLng, {
          radius: 7,
          color: stroke,
          weight: 2,
          fillColor: dotColor,
          fillOpacity: 1,
        }).addTo(map);
      } else {
        deviceMarkerRef.current.setLatLng(latLng);
      }

      const accuracyRadius = typeof deviceAccuracyM === 'number' && deviceAccuracyM > 0 ? deviceAccuracyM : null;
      if (accuracyRadius) {
        if (!deviceAccuracyRef.current) {
          deviceAccuracyRef.current = L.circle(latLng, {
            radius: accuracyRadius,
            color: dotColor,
            weight: 1,
            fillColor: dotColor,
            fillOpacity: 0.12,
          }).addTo(map);
        } else {
          deviceAccuracyRef.current.setLatLng(latLng);
          deviceAccuracyRef.current.setRadius(accuracyRadius);
        }
      } else {
        deviceAccuracyRef.current?.remove();
        deviceAccuracyRef.current = null;
      }
    });
  }, [devicePoint, deviceAccuracyM]);

  return (
    <div
      ref={containerRef}
      className="bg-map-bg border-map-border h-56 w-full rounded-xl border"
      role="application"
      aria-label="Peta area berjualan. Klik atau geser pin untuk menentukan titik."
    />
  );
}
