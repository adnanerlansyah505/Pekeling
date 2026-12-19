'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import { Crosshair, Loader2, Minus, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Vendor } from '@/lib/demo-vendors';
import {
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  PILOT_ZOOM,
  type MapPoint,
} from '@/platform/map';

const LOCATION_ZOOM = 15;

interface VendorMapProps {
  vendors: Vendor[];
  center: MapPoint;
  selectedId: string | null;
  radiusMetres: number;
  locating: boolean;
  className?: string;
  onSelect: (vendor: Vendor) => void;
  onLocate: () => void;
}

function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function isFinitePoint(point: MapPoint): boolean {
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function VendorMap({
  vendors,
  center,
  selectedId,
  radiusMetres,
  locating,
  className,
  onSelect,
  onLocate,
}: VendorMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const userMarkerRef = useRef<Leaflet.Marker | null>(null);
  const radiusCircleRef = useRef<Leaflet.Circle | null>(null);
  const markersRef = useRef(new Map<string, Leaflet.Marker>());
  const ribbonsRef = useRef(
    new Map<string, { marker: Leaflet.Marker; span: HTMLElement }>(),
  );
  const lastCenterRef = useRef<MapPoint | null>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const [ready, setReady] = useState(false);

  const centerRef = useRef(center);
  const radiusRef = useRef(radiusMetres);
  const vendorsRef = useRef(vendors);
  const onSelectRef = useRef(onSelect);
  centerRef.current = center;
  radiusRef.current = radiusMetres;
  vendorsRef.current = vendors;
  onSelectRef.current = onSelect;

  // Ribbons are absolutely positioned pills. Keep them in a collision-free
  // vertical order so close vendors never stack their labels on top of each
  // other (the demo vendors are only ~200-400 m apart).
  const layoutRibbonsRef = useRef<() => void>(() => {});
  layoutRibbonsRef.current = () => {
    const map = mapRef.current;
    if (!map) return;

    const size = map.getSize();
    if (!size || size.x <= 0 || size.y <= 0) return;

    const padding = 6;
    const gap = 4;
    const entries = [...ribbonsRef.current.entries()]
      .map(([id, entry]) => {
        const point = map.latLngToContainerPoint(entry.marker.getLatLng());
        return {
          id,
          span: entry.span,
          point,
          width: entry.span.offsetWidth,
          height: entry.span.offsetHeight,
          y: point.y - entry.span.offsetHeight / 2,
        };
      })
      .filter((entry) => entry.width > 0 && entry.height > 0)
      .sort((a, b) => a.y - b.y);

    let bottom = padding;
    for (const entry of entries) {
      entry.y = Math.max(entry.y, bottom);
      bottom = entry.y + entry.height + gap;
    }

    const overflow = bottom - gap - (size.y - padding);
    if (overflow > 0) {
      for (const entry of entries) {
        entry.y = Math.max(padding, entry.y - overflow);
      }
    }

    for (const entry of entries) {
      let left = entry.point.x + 12;
      if (left + entry.width > size.x - padding) {
        left = entry.point.x - entry.width - 12;
      }
      left = Math.max(padding, left);
      entry.span.style.transform = `translate(${left - entry.point.x}px, ${
        entry.y - entry.point.y
      }px)`;
    }
  };

  useEffect(() => {
    let disposed = false;
    const markers = markersRef.current;
    const ribbons = ribbonsRef.current;

    void import('leaflet').then((L) => {
      const container = containerRef.current;
      if (disposed || !container) return;

      const initial = centerRef.current;
      if (!isFinitePoint(initial)) return;
      const map = L.map(container, {
        center: [initial.latitude, initial.longitude],
        zoom: PILOT_ZOOM,
        zoomControl: false,
        attributionControl: false,
      });
      L.control.attribution({ prefix: false }).addTo(map);
      L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map);

      const primary = tokenColor('--primary');
      const radiusCircle = L.circle([initial.latitude, initial.longitude], {
        radius: radiusRef.current,
        color: primary,
        fillColor: primary,
        fillOpacity: 0.08,
        weight: 2,
      }).addTo(map);

      const layer = L.layerGroup().addTo(map);

      // A dedicated pane keeps the "Kamu" pin above every vendor tooltip.
      map.createPane('vendorUserPane').style.zIndex = '700';
      const userMarker = L.marker([initial.latitude, initial.longitude], {
        pane: 'vendorUserPane',
        icon: L.divIcon({
          className: 'vendor-map-user-icon',
          html: '',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
        zIndexOffset: 1000,
      }).addTo(map);

      mapRef.current = map;
      layerRef.current = layer;
      userMarkerRef.current = userMarker;
      radiusCircleRef.current = radiusCircle;

      // The same map switches between fixed mobile and grid desktop layouts.
      const observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(container);
      observerRef.current = observer;

      // Ribbons are markers too, so their screen distance changes on every
      // pan/zoom. Re-run collision avoidance once the map has settled.
      map.on('moveend zoomend resize', () => layoutRibbonsRef.current());

      if (!disposed) setReady(true);
    });

    return () => {
      disposed = true;
      observerRef.current?.disconnect();
      observerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      userMarkerRef.current = null;
      radiusCircleRef.current = null;
      markers.clear();
      ribbons.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!ready || !map || !layer) return;

    void import('leaflet').then((L) => {
      if (mapRef.current !== map || layerRef.current !== layer) return;
      layer.clearLayers();
      markersRef.current.clear();
      ribbonsRef.current.clear();

      const pin = tokenColor('--map-pin');
      for (const vendor of vendors) {
        if (!vendor.coordinates) continue;
        const { latitude, longitude } = vendor.coordinates;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;

        L.circle([latitude, longitude], {
          radius: vendor.status === 'fresh' ? 70 : 160,
          color: pin,
          fillColor: pin,
          fillOpacity: 0.16,
          weight: 2,
        }).addTo(layer);

        const marker = L.marker([latitude, longitude], {
          icon: L.divIcon({
            className: 'vendor-map-pin-icon',
            html: String(vendor.number),
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        });
        const ribbonVariant = ((vendor.number - 1) % 3) + 1;
        const ribbon = L.marker([latitude, longitude], {
          pane: 'tooltipPane',
          interactive: false,
          keyboard: false,
          zIndexOffset: 500,
          icon: L.divIcon({
            className: `vendor-map-ribbon vendor-map-ribbon-${ribbonVariant}`,
            html: `<span>${escapeHtml(`${vendor.number} - ${vendor.name}`)}</span>`,
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
        }).addTo(layer);
        const ribbonSpan = ribbon.getElement()?.querySelector('span');
        if (ribbonSpan instanceof HTMLElement) {
          ribbonsRef.current.set(vendor.id, { marker: ribbon, span: ribbonSpan });
        }

        marker.on('click', () => onSelectRef.current(vendor));
        marker.addTo(layer);
        markersRef.current.set(vendor.id, marker);
      }

      for (const [, marker] of markersRef.current) {
        marker.getElement()?.setAttribute('data-active', 'false');
      }

      layoutRibbonsRef.current();
      requestAnimationFrame(() => layoutRibbonsRef.current());
    });
  }, [ready, vendors]);

  useEffect(() => {
    if (!ready) return;
    for (const [id, marker] of markersRef.current) {
      marker.getElement()?.setAttribute('data-active', String(id === selectedId));
    }
  }, [ready, selectedId]);

  useEffect(() => {
    if (!ready || !isFinitePoint(center)) return;

    const point = { latitude: center.latitude, longitude: center.longitude };
    userMarkerRef.current?.setLatLng([point.latitude, point.longitude]);
    radiusCircleRef.current?.setLatLng([point.latitude, point.longitude]);

    const previous = lastCenterRef.current;

    // Every locate press must recenter, even when the device reports the same
    // coordinates as before (the user may have panned or zoomed away since).
    // The first sync keeps the initial overview zoom.
    if (previous) {
      const map = mapRef.current;
      const size = map?.getSize();
      // Leaflet's flyTo projects intermediate points; a zero-sized (hidden)
      // container makes that projection NaN and throws.
      if (map && size && size.x > 0 && size.y > 0) {
        map.flyTo([point.latitude, point.longitude], LOCATION_ZOOM, { duration: 0.8 });
      }
    }
    lastCenterRef.current = point;
  }, [center, ready]);

  useEffect(() => {
    if (!ready) return;
    radiusCircleRef.current?.setRadius(radiusMetres);
  }, [radiusMetres, ready]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className={cn('bg-map-bg absolute inset-0 z-0 h-full w-full', className)}
        role="application"
        aria-label="Peta pedagang di sekitarmu. Klik marker untuk melihat detail."
      />

      <div className="absolute right-4 bottom-[calc(46svh+1rem)] z-[1100] flex items-center gap-2 lg:top-4 lg:bottom-auto lg:flex-col lg:items-end">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="rounded-full shadow-md"
          onClick={onLocate}
          disabled={locating}
        >
          {locating ? <Loader2 className="animate-spin" /> : <Crosshair />}
          Lokasi saya
        </Button>

        <div className="flex gap-2 lg:flex-col">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="shadow-md"
            aria-label="Perbesar peta"
            onClick={() => mapRef.current?.zoomIn()}
          >
            <Plus />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="shadow-md"
            aria-label="Perkecil peta"
            onClick={() => mapRef.current?.zoomOut()}
          >
            <Minus />
          </Button>
        </div>
      </div>

      <div className="absolute bottom-6 left-4 z-[1100] hidden max-w-[15rem] rounded-xl border border-border bg-card/95 p-3 shadow-sm lg:block">
        <div className="flex items-center gap-2 text-[11px] font-medium text-foreground">
          <span className="bg-lime size-2 rounded-full" /> Lokasi terkini
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="bg-stale size-2 rounded-full" /> Lokasi terakhir
        </div>
        <p className="mt-2 border-t border-divider pt-2 text-[10px] leading-snug text-muted-foreground">
          Lokasi bisa berubah. Cek waktu pembaruan sebelum berangkat.
        </p>
      </div>
    </div>
  );
}
