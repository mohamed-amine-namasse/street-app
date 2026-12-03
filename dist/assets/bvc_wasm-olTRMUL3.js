/* @ts-self-types="./bvc_wasm.d.ts" */
import { startWorkers } from './snippets/wasm-bindgen-rayon-38edf6e439f6d70d/src/workerHelpers.js';


/**
 * A BVCF container: profile byte, file meta, and per-tile access.
 *
 * Holds the container bytes ONCE (the single JS→wasm input copy
 * becomes the backing buffer) plus integer `(offset, len)` ranges —
 * no per-tile re-copy at open, no per-tile allocations to free. Tiles
 * are sliced on demand; ranges were bounds-checked at parse time.
 */
export class BvcFile {
    static __wrap(ptr) {
        const obj = Object.create(BvcFile.prototype);
        obj.__wbg_ptr = ptr;
        BvcFileFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        BvcFileFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_bvcfile_free(ptr, 0);
    }
    /**
     * Splat position fixed-point grid bits (`meters = q / 2^fractional_bits`);
     * 0 when the container carries no splat metadata.
     * @returns {number}
     */
    get fractional_bits() {
        const ret = wasm.bvcfile_fractional_bits(this.__wbg_ptr);
        return ret;
    }
    /**
     * Container metadata kind: 0 = none, 1 = splat-v1, 2 = point-cloud-v1.
     * @returns {number}
     */
    get meta_kind() {
        const ret = wasm.bvcfile_meta_kind(this.__wbg_ptr);
        return ret;
    }
    /**
     * Parse a `.bvc` container (header + tile directory).
     *
     * Takes the bytes by value: wasm-bindgen materializes the JS
     * `Uint8Array` into wasm memory exactly once and that buffer IS
     * the file's backing store (the caller's JS array is unaffected).
     * @param {Uint8Array} bytes
     * @returns {BvcFile}
     */
    static open(bytes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.bvcfile_open(retptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return BvcFile.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Point-cloud per-axis dequant offset `[ox, oy, oz]`; `undefined` otherwise.
     * @returns {Float64Array | undefined}
     */
    point_offset() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.bvcfile_point_offset(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            let v1;
            if (r0 !== 0) {
                v1 = getArrayF64FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export2(r0, r1 * 8, 8);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Point-cloud per-axis dequant scale `[sx, sy, sz]`
     * (`world = q*scale + offset`); `undefined` for non-point-cloud files.
     * @returns {Float64Array | undefined}
     */
    point_scale() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.bvcfile_point_scale(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            let v1;
            if (r0 !== 0) {
                v1 = getArrayF64FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export2(r0, r1 * 8, 8);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Decode tile `i` as a point-cloud tile (profile 0 files).
     *
     * Goes through the CONTAINER, so it decodes against the container's
     * codec-6 tables. `PointTile::decode` on the same bytes cannot: a tile
     * from a container-scope file is not self-describing.
     * @param {number} i
     * @returns {PointTile}
     */
    point_tile(i) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.bvcfile_point_tile(retptr, this.__wbg_ptr, i);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return PointTile.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Decode tile `i` into `dec`'s scratch (streaming shape: one
     * decoder, many tiles, reused capacities — see
     * [`PointTileDecoder`]). Returns the tile's point count.
     * @param {number} i
     * @param {PointTileDecoder} dec
     * @returns {number}
     */
    point_tile_into(i, dec) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(dec, PointTileDecoder);
            wasm.bvcfile_point_tile_into(retptr, this.__wbg_ptr, i, dec.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * [`PointTileDecoder::decode_select`] on tile `i`, against the
     * container's codec-6 tables.
     * @param {number} i
     * @param {PointTileDecoder} dec
     * @param {number} channels
     * @returns {number}
     */
    point_tile_select_into(i, dec, channels) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(dec, PointTileDecoder);
            wasm.bvcfile_point_tile_select_into(retptr, this.__wbg_ptr, i, dec.__wbg_ptr, channels);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {number}
     */
    get profile() {
        const ret = wasm.bvcfile_profile(this.__wbg_ptr);
        return ret;
    }
    /**
     * [`PointTileDecoder::query`] on tile `i`, against the container's
     * codec-6 tables. Returns the number of points that passed.
     * @param {number} i
     * @param {PointTileDecoder} dec
     * @param {Query} q
     * @param {number} wanted
     * @returns {number}
     */
    query_tile_into(i, dec, q, wanted) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(dec, PointTileDecoder);
            _assertClass(q, Query);
            wasm.bvcfile_query_tile_into(retptr, this.__wbg_ptr, i, dec.__wbg_ptr, q.__wbg_ptr, wanted);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Container SH-degree hint (splat-v1), else 0.
     * @returns {number}
     */
    get sh_degree() {
        const ret = wasm.bvcfile_sh_degree(this.__wbg_ptr);
        return ret;
    }
    /**
     * Decode tile `i` as a splat tile (profile 1 files).
     * @param {number} i
     * @returns {SplatTile}
     */
    splat_tile(i) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.bvcfile_splat_tile(retptr, this.__wbg_ptr, i);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return SplatTile.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Decode tile `i` straight into the GPU data-texture arena the
     * SDK's `packing.ts` builds in scalar JS — ONE boundary call and
     * ONE copy instead of 19 getters plus per-splat JS bit-packing.
     *
     * Layout (little-endian, every section 16-byte aligned;
     * `packing.ts` is the byte-parity oracle):
     * ```text
     * [ 0..16)          header: u32 count, u32 sh_degree,
     *                           u32 flags = 0, u32 reserved = 0
     * [16..16+16n)      positions, RGBA32I: [x, y, z, 0] per splat
     * [..+16n)          attribs, RGBA32UI per splat:
     *                     w0 = scaleX | scaleY<<8 | scaleZ<<16 | rotIdx<<24
     *                     w1 = (rotA & 0xffff) | (rotB & 0xffff)<<16
     *                     w2 = (rotC & 0xffff) | opacity<<16 | colorR<<24
     *                     w3 = colorG | colorB<<8
     * [..+stride·n)     sh, RGBA8UI: channel-inner bands (9/15/21 per
     *                   degree), zero-padded to stride =
     *                   ceil([0,9,24,45][deg]/4)·4; absent at deg 0
     * ```
     * @param {number} i
     * @returns {Uint8Array}
     */
    splat_tile_gpu(i) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.bvcfile_splat_tile_gpu(retptr, this.__wbg_ptr, i);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Streaming twin of [`splat_tile_gpu`]: decode into the decoder's
     * scratch, then pack the GPU arena from it. Same arena bytes as
     * `splat_tile_gpu` (one boundary copy), minus the per-tile decode
     * allocations.
     * @param {number} i
     * @param {SplatTileDecoder} dec
     * @returns {Uint8Array}
     */
    splat_tile_gpu_into(i, dec) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(dec, SplatTileDecoder);
            wasm.bvcfile_splat_tile_gpu_into(retptr, this.__wbg_ptr, i, dec.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Streaming twin of [`splat_tile`]: decode tile `i` into the
     * decoder's reused scratch buffers (`decode_splat_tile_into`) —
     * one decoder per stream, thousands of tiles, no per-tile
     * allocation churn. Returns the splat count.
     * @param {number} i
     * @param {SplatTileDecoder} dec
     * @returns {number}
     */
    splat_tile_into(i, dec) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            _assertClass(dec, SplatTileDecoder);
            wasm.bvcfile_splat_tile_into(retptr, this.__wbg_ptr, i, dec.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {number}
     */
    get tile_count() {
        const ret = wasm.bvcfile_tile_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Tile directory as `2 × tile_count` values: `offset, len` per
     * tile (container-relative). Lets a caller slice per-tile bytes
     * on the JS side (e.g. to ship one tile to a worker) without
     * another wasm round-trip.
     * @returns {Uint32Array}
     */
    tile_ranges() {
        const ret = wasm.bvcfile_tile_ranges(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) BvcFile.prototype[Symbol.dispose] = BvcFile.prototype.free;

/**
 * A decoded glTF/glb BVC **point-cloud** tile (`BITRUVIUS_pointcloud_bvc` on a
 * POINTS primitive) — the point sibling of [`GltfSplatCloud`]. Exposes the same
 * channel getters as [`PointTile`] plus the glTF node transform, so the SDK TS
 * layer treats a glb point tile like any other BVC point tile.
 *
 * Decode-only by construction (the encoder is licensed/native and is never
 * compiled into the browser bundle).
 */
export class GltfPointCloud {
    static __wrap(ptr) {
        const obj = Object.create(GltfPointCloud.prototype);
        obj.__wbg_ptr = ptr;
        GltfPointCloudFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GltfPointCloudFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_gltfpointcloud_free(ptr, 0);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    classification() {
        const ret = wasm.gltfpointcloud_classification(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    get count() {
        const ret = wasm.gltfpointcloud_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Decode a whole `.glb` point-cloud tile carrying a BVC-compressed
     * bufferView (`BITRUVIUS_pointcloud_bvc` on a POINTS primitive).
     * @param {Uint8Array} glb
     * @returns {GltfPointCloud}
     */
    static decode(glb) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(glb, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.gltfpointcloud_decode(retptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return GltfPointCloud.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {Uint32Array | undefined}
     */
    gps_hi() {
        const ret = wasm.gltfpointcloud_gps_hi(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint32Array | undefined}
     */
    gps_lo() {
        const ret = wasm.gltfpointcloud_gps_lo(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    intensity() {
        const ret = wasm.gltfpointcloud_intensity(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * glTF node transform, column-major 4×4 (16 floats); identity if the tile
     * declares none. Fold into the per-tile model matrix.
     * @returns {Float32Array}
     */
    get nodeMatrix() {
        const ret = wasm.gltfpointcloud_nodeMatrix(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    number_of_returns() {
        const ret = wasm.gltfpointcloud_number_of_returns(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Per-axis quantization offset — `world = i32 * scale + offset`. Length 3.
     * @returns {Float64Array}
     */
    get offset() {
        const ret = wasm.gltfpointcloud_offset(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    point_source_id() {
        const ret = wasm.gltfpointcloud_point_source_id(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    return_number() {
        const ret = wasm.gltfpointcloud_return_number(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_b() {
        const ret = wasm.gltfpointcloud_rgb_b(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_g() {
        const ret = wasm.gltfpointcloud_rgb_g(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_r() {
        const ret = wasm.gltfpointcloud_rgb_r(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Per-axis quantization scale — `world = i32 * scale + offset`. Length 3.
     * @returns {Float64Array}
     */
    get scale() {
        const ret = wasm.gltfpointcloud_scale(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array | undefined}
     */
    scan_angle() {
        const ret = wasm.gltfpointcloud_scan_angle(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    user_data() {
        const ret = wasm.gltfpointcloud_user_data(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    x() {
        const ret = wasm.gltfpointcloud_x(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    y() {
        const ret = wasm.gltfpointcloud_y(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    z() {
        const ret = wasm.gltfpointcloud_z(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) GltfPointCloud.prototype[Symbol.dispose] = GltfPointCloud.prototype.free;

/**
 * A decoded glTF/glb gaussian-splat tile (BVC compression extension,
 * `BITRUVIUS_gaussian_splatting_bvc`), dequantized into float SoA
 * attribute arrays plus the glTF node transform.
 *
 * Decode-only by construction — the encoder is licensed/native and is
 * never compiled into the browser bundle. The API mirrors turbospz's
 * `GltfSplatCloud` byte-for-byte so the SDK TS layer is identical for
 * both codecs:
 * positions/scales 3·N, rotations 4·N (xyzw), alphas 1·N, colors 3·N
 * (RGB DC), sh = N · coeffs(shDegree).
 */
export class GltfSplatCloud {
    static __wrap(ptr) {
        const obj = Object.create(GltfSplatCloud.prototype);
        obj.__wbg_ptr = ptr;
        GltfSplatCloudFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GltfSplatCloudFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_gltfsplatcloud_free(ptr, 0);
    }
    /**
     * @returns {Float32Array}
     */
    alphas() {
        const ret = wasm.gltfsplatcloud_alphas(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Float32Array}
     */
    colors() {
        const ret = wasm.gltfsplatcloud_colors(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Decode a whole `.glb` gaussian-splat tile carrying a BVC-compressed
     * bufferView (`KHR_gaussian_splatting` +
     * `BITRUVIUS_gaussian_splatting_bvc`).
     * @param {Uint8Array} glb
     * @returns {GltfSplatCloud}
     */
    static decode(glb) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(glb, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.gltfsplatcloud_decode(retptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return GltfSplatCloud.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * glTF node transform, column-major 4×4 (16 floats); identity if the
     * tile declares none. Fold into the per-tile model matrix.
     * @returns {Float32Array}
     */
    get nodeMatrix() {
        const ret = wasm.gltfsplatcloud_nodeMatrix(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    get numPoints() {
        const ret = wasm.gltfsplatcloud_numPoints(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Float32Array}
     */
    positions() {
        const ret = wasm.gltfsplatcloud_positions(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Float32Array}
     */
    rotations() {
        const ret = wasm.gltfsplatcloud_rotations(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Float32Array}
     */
    scales() {
        const ret = wasm.gltfsplatcloud_scales(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Float32Array}
     */
    sh() {
        const ret = wasm.gltfsplatcloud_sh(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    get shDegree() {
        const ret = wasm.gltfsplatcloud_shDegree(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) GltfSplatCloud.prototype[Symbol.dispose] = GltfSplatCloud.prototype.free;

/**
 * A decoded point-cloud tile. Channel getters return typed arrays
 * (`Int32Array` / `Uint16Array` / `Uint8Array`); absent optional
 * channels return `undefined`.
 */
export class PointTile {
    static __wrap(ptr) {
        const obj = Object.create(PointTile.prototype);
        obj.__wbg_ptr = ptr;
        PointTileFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        PointTileFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_pointtile_free(ptr, 0);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    classification() {
        const ret = wasm.pointtile_classification(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    get count() {
        const ret = wasm.pointtile_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Decode one BVC point-cloud tile from its wire bytes.
     * @param {Uint8Array} bytes
     * @returns {PointTile}
     */
    static decode(bytes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.pointtile_decode(retptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return PointTile.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {Uint32Array | undefined}
     */
    gps_hi() {
        const ret = wasm.pointtile_gps_hi(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * GPS time in integer microseconds, split into low/high u32
     * halves (JS BigInt64Array round-trips poorly through bindgen's
     * ABI floor — reassemble as `lo + hi * 2**32` if needed).
     * @returns {Uint32Array | undefined}
     */
    gps_lo() {
        const ret = wasm.pointtile_gps_lo(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    intensity() {
        const ret = wasm.pointtile_intensity(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    number_of_returns() {
        const ret = wasm.pointtile_number_of_returns(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    point_source_id() {
        const ret = wasm.pointtile_point_source_id(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    return_number() {
        const ret = wasm.pointtile_return_number(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_b() {
        const ret = wasm.pointtile_rgb_b(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_g() {
        const ret = wasm.pointtile_rgb_g(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_r() {
        const ret = wasm.pointtile_rgb_r(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array | undefined}
     */
    scan_angle() {
        const ret = wasm.pointtile_scan_angle(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    user_data() {
        const ret = wasm.pointtile_user_data(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    x() {
        const ret = wasm.pointtile_x(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    y() {
        const ret = wasm.pointtile_y(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    z() {
        const ret = wasm.pointtile_z(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) PointTile.prototype[Symbol.dispose] = PointTile.prototype.free;

export class PointTileDecoder {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        PointTileDecoderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_pointtiledecoder_free(ptr, 0);
    }
    /**
     * Channels present in the last decoded tile, by getter family:
     * `"x"`/`"y"`/`"z"` (always), `"rgb"` (rgb_r/g/b), `"intensity"`,
     * `"classification"`, `"gps"` (gps_lo/hi). Same presence signal
     * as the getters themselves (absent → `undefined`), queryable
     * without copying a channel out.
     * @returns {string[]}
     */
    channels() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.pointtiledecoder_channels(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
            wasm.__wbindgen_export2(r0, r1 * 4, 4);
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    classification() {
        const ret = wasm.pointtiledecoder_classification(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `classification`. See [`PointTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    classification_view() {
        const ret = wasm.pointtiledecoder_classification_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    get count() {
        const ret = wasm.pointtiledecoder_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Decode one BVC point-cloud tile from its wire bytes into the
     * scratch, reusing its capacities. Every field is fully
     * overwritten; channels absent from THIS tile are cleared to
     * `None`. Returns the tile's point count.
     * @param {Uint8Array} bytes
     * @returns {number}
     */
    decode(bytes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.pointtiledecoder_decode(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Decode only the channels in `channels` (bit `id` per channel, the
     * codec's ids: 0-2 xyz, 3-5 rgb, 6 intensity, 7 classification, 8
     * gps, 9 return number, 10 number of returns, 11 scan angle, 12 point
     * source, 13 user data, 14 flags) into the scratch; the decoder pulls
     * what they depend on and surfaces only what was asked (the others
     * read as absent). Returns the tile's point count.
     * @param {Uint8Array} bytes
     * @param {number} channels
     * @returns {number}
     */
    decode_select(bytes, channels) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.pointtiledecoder_decode_select(retptr, this.__wbg_ptr, ptr0, len0, channels);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {Uint32Array | undefined}
     */
    gps_hi() {
        const ret = wasm.pointtiledecoder_gps_hi(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * GPS time in integer microseconds, split into low/high u32
     * halves (JS BigInt64Array round-trips poorly through bindgen's
     * ABI floor — reassemble as `lo + hi * 2**32` if needed).
     * @returns {Uint32Array | undefined}
     */
    gps_lo() {
        const ret = wasm.pointtiledecoder_gps_lo(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of GPS time as integer microseconds, `BigInt64Array` —
     * the resident i64 buffer itself, not the u32 halves `gps_lo`/`gps_hi`
     * synthesize. See [`PointTileDecoder::x_view`] for the lifetime.
     * @returns {BigInt64Array | undefined}
     */
    gps_view() {
        const ret = wasm.pointtiledecoder_gps_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * The last `query`'s per-point mask (1 = passed), the tile's length;
     * `undefined` before any query.
     * @returns {Uint8Array | undefined}
     */
    hit_mask() {
        const ret = wasm.pointtiledecoder_hit_mask(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    intensity() {
        const ret = wasm.pointtiledecoder_intensity(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `intensity`. See [`PointTileDecoder::x_view`].
     * @returns {Uint16Array | undefined}
     */
    intensity_view() {
        const ret = wasm.pointtiledecoder_intensity_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * An empty decoder (no allocations yet; capacity accretes to the
     * largest tile decoded and then holds steady).
     */
    constructor() {
        const ret = wasm.pointtiledecoder_new();
        this.__wbg_ptr = ret;
        PointTileDecoderFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    number_of_returns() {
        const ret = wasm.pointtiledecoder_number_of_returns(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `number_of_returns`. See [`PointTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    number_of_returns_view() {
        const ret = wasm.pointtiledecoder_number_of_returns_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    point_source_id() {
        const ret = wasm.pointtiledecoder_point_source_id(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `point_source_id`. See [`PointTileDecoder::x_view`].
     * @returns {Uint16Array | undefined}
     */
    point_source_id_view() {
        const ret = wasm.pointtiledecoder_point_source_id_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * The attribute-selective decode (tier 1 and the tier-2 box): the
     * tile's block records skip what they can, the predicate's channels
     * are decoded for the blocks left, the `wanted` channels (a mask as in
     * `decode_select`; xyz always under a box) for the blocks with hits.
     * Afterwards the getters hold the wanted channels (a point outside a
     * hit block reads as zero) and `hit_mask` says which points passed.
     * Returns the number of points that passed.
     * @param {Uint8Array} bytes
     * @param {Query} q
     * @param {number} wanted
     * @returns {number}
     */
    query(bytes, q, wanted) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            _assertClass(q, Query);
            wasm.pointtiledecoder_query(retptr, this.__wbg_ptr, ptr0, len0, q.__wbg_ptr, wanted);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * The last `query`'s counts: `[points, hits, blocks, blocks_skipped,
     * blocks_hit]`; `undefined` before any query.
     * @returns {Uint32Array | undefined}
     */
    query_counts() {
        const ret = wasm.pointtiledecoder_query_counts(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    return_number() {
        const ret = wasm.pointtiledecoder_return_number(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `return_number`. See [`PointTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    return_number_view() {
        const ret = wasm.pointtiledecoder_return_number_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_b() {
        const ret = wasm.pointtiledecoder_rgb_b(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the blue channel. See [`PointTileDecoder::x_view`].
     * @returns {Uint16Array | undefined}
     */
    rgb_b_view() {
        const ret = wasm.pointtiledecoder_rgb_b_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_g() {
        const ret = wasm.pointtiledecoder_rgb_g(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the green channel. See [`PointTileDecoder::x_view`].
     * @returns {Uint16Array | undefined}
     */
    rgb_g_view() {
        const ret = wasm.pointtiledecoder_rgb_g_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint16Array | undefined}
     */
    rgb_r() {
        const ret = wasm.pointtiledecoder_rgb_r(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the red channel. See [`PointTileDecoder::x_view`].
     * @returns {Uint16Array | undefined}
     */
    rgb_r_view() {
        const ret = wasm.pointtiledecoder_rgb_r_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array | undefined}
     */
    scan_angle() {
        const ret = wasm.pointtiledecoder_scan_angle(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `scan_angle`. See [`PointTileDecoder::x_view`].
     * @returns {Int16Array | undefined}
     */
    scan_angle_view() {
        const ret = wasm.pointtiledecoder_scan_angle_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    user_data() {
        const ret = wasm.pointtiledecoder_user_data(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `user_data`. See [`PointTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    user_data_view() {
        const ret = wasm.pointtiledecoder_user_data_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    x() {
        const ret = wasm.pointtiledecoder_x(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `x`. See the note above this method group: valid
     * until the next `decode` on this decoder, or until wasm memory grows.
     * @returns {Int32Array}
     */
    x_view() {
        const ret = wasm.pointtiledecoder_x_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    y() {
        const ret = wasm.pointtiledecoder_y(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `y`. See [`PointTileDecoder::x_view`].
     * @returns {Int32Array}
     */
    y_view() {
        const ret = wasm.pointtiledecoder_y_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    z() {
        const ret = wasm.pointtiledecoder_z(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `z`. See [`PointTileDecoder::x_view`].
     * @returns {Int32Array}
     */
    z_view() {
        const ret = wasm.pointtiledecoder_z_view(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) PointTileDecoder.prototype[Symbol.dispose] = PointTileDecoder.prototype.free;

/**
 * A streaming point-cloud decoder: one scratch [`bvc::PointCloudTile`]
 * whose vector capacities are REUSED across `decode` calls (the core
 * `decode_tile_into` shape, issue #134) — no per-tile multi-MB
 * alloc/free churn, no wasm memory-growth pressure. Channel getters
 * mirror [`PointTile`]'s exactly (same names, same typed-array kinds;
 * absent optional channels return `undefined`) but read the scratch,
 * i.e. the LAST decoded tile.
 * A query for the attribute-selective decode (`bvc::query::Predicate`
 * and the tier-2 box), built by setters: one entry per field, a list or a
 * range each, AND across entries; a field the tile does not carry
 * matches nothing.
 */
export class Query {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        QueryFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_query_free(ptr, 0);
    }
    /**
     * The tier-2 box in the tile's integer grid, inclusive; xy only.
     * @param {number} x0
     * @param {number} x1
     * @param {number} y0
     * @param {number} y1
     */
    bbox(x0, x1, y0, y1) {
        wasm.query_bbox(this.__wbg_ptr, x0, x1, y0, y1);
    }
    /**
     * The box's z range, beside `bbox`.
     * @param {number} z0
     * @param {number} z1
     */
    bbox_z(z0, z1) {
        wasm.query_bbox_z(this.__wbg_ptr, z0, z1);
    }
    /**
     * Classification codes to keep (a list).
     * @param {Uint8Array} codes
     */
    class(codes) {
        const ptr0 = passArray8ToWasm0(codes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.query_class(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Bits of the LAS 1.4 flags byte that must be set, and bits that must
     * be clear.
     * @param {number} set
     * @param {number} clear
     */
    flags(set, clear) {
        wasm.query_flags(this.__wbg_ptr, set, clear);
    }
    /**
     * A GPS-time window in integer microseconds (JS numbers are exact to
     * 2^53, which holds every microsecond timestamp).
     * @param {number} lo_us
     * @param {number} hi_us
     */
    gps(lo_us, hi_us) {
        wasm.query_gps(this.__wbg_ptr, lo_us, hi_us);
    }
    /**
     * @param {number} lo
     * @param {number} hi
     */
    intensity(lo, hi) {
        wasm.query_intensity(this.__wbg_ptr, lo, hi);
    }
    constructor() {
        const ret = wasm.query_new();
        this.__wbg_ptr = ret;
        QueryFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Numbers of returns to keep (0..15).
     * @param {Uint8Array} values
     */
    number_of_returns(values) {
        const ptr0 = passArray8ToWasm0(values, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.query_number_of_returns(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {Uint16Array} ids
     */
    point_source(ids) {
        const ptr0 = passArray16ToWasm0(ids, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.query_point_source(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Return numbers to keep (0..15).
     * @param {Uint8Array} values
     */
    return_number(values) {
        const ptr0 = passArray8ToWasm0(values, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.query_return_number(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * `"last"`, `"first"`, `"single"` or `"intermediate"`.
     * @param {string} kind
     */
    returns(kind) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export3);
            const len0 = WASM_VECTOR_LEN;
            wasm.query_returns(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @param {number} lo
     * @param {number} hi
     */
    scan_angle(lo, hi) {
        wasm.query_scan_angle(this.__wbg_ptr, lo, hi);
    }
    /**
     * @param {Uint8Array} values
     */
    user_data(values) {
        const ptr0 = passArray8ToWasm0(values, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.query_user_data(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) Query.prototype[Symbol.dispose] = Query.prototype.free;

/**
 * A decoded splat tile. SH comes back band-concatenated per the
 * `SplatSh` layout (sh1 = n×9, sh2 = n×15, sh3 = n×21).
 */
export class SplatTile {
    static __wrap(ptr) {
        const obj = Object.create(SplatTile.prototype);
        obj.__wbg_ptr = ptr;
        SplatTileFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SplatTileFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_splattile_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get count() {
        const ret = wasm.splattile_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Decode one BVC splat tile from its wire bytes.
     * @param {Uint8Array} bytes
     * @returns {SplatTile}
     */
    static decode(bytes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.splattile_decode(retptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return SplatTile.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * @returns {Uint8Array}
     */
    opacity() {
        const ret = wasm.splattile_opacity(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    rgb_b() {
        const ret = wasm.splattile_rgb_b(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    rgb_g() {
        const ret = wasm.splattile_rgb_g(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    rgb_r() {
        const ret = wasm.splattile_rgb_r(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array}
     */
    rot_a() {
        const ret = wasm.splattile_rot_a(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array}
     */
    rot_b() {
        const ret = wasm.splattile_rot_b(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int16Array}
     */
    rot_c() {
        const ret = wasm.splattile_rot_c(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    rot_idx() {
        const ret = wasm.splattile_rot_idx(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    scale_x() {
        const ret = wasm.splattile_scale_x(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    scale_y() {
        const ret = wasm.splattile_scale_y(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array}
     */
    scale_z() {
        const ret = wasm.splattile_scale_z(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    sh1() {
        const ret = wasm.splattile_sh1(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    sh2() {
        const ret = wasm.splattile_sh2(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Uint8Array | undefined}
     */
    sh3() {
        const ret = wasm.splattile_sh3(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {number}
     */
    sh_degree() {
        const ret = wasm.splattile_sh_degree(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Int32Array}
     */
    x() {
        const ret = wasm.splattile_x(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    y() {
        const ret = wasm.splattile_y(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * @returns {Int32Array}
     */
    z() {
        const ret = wasm.splattile_z(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) SplatTile.prototype[Symbol.dispose] = SplatTile.prototype.free;

/**
 * Streaming splat decoder: a reused scratch [`bvc::SplatTile`] fed by
 * `decode_splat_tile_into` — the splat twin of [`PointTileDecoder`]
 * (#134 shape: per-stream buffer reuse instead of per-tile
 * allocation). Channel getters live on [`SplatTile`] (decode a tile
 * there when you need per-channel arrays); this decoder feeds the
 * GPU-arena product path.
 */
export class SplatTileDecoder {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SplatTileDecoderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_splattiledecoder_free(ptr, 0);
    }
    /**
     * Splat count of the last decode (0 before any decode).
     * @returns {number}
     */
    get count() {
        const ret = wasm.splattiledecoder_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Decode one splat tile into the reused scratch. Returns the
     * splat count.
     * @param {Uint8Array} bytes
     * @returns {number}
     */
    decode(bytes) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.splattiledecoder_decode(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return r0 >>> 0;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    constructor() {
        const ret = wasm.splattiledecoder_new();
        this.__wbg_ptr = ret;
        SplatTileDecoderFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Zero-copy view of `opacity`. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    opacity_view() {
        const ret = wasm.splattiledecoder_opacity_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the blue channel. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    rgb_b_view() {
        const ret = wasm.splattiledecoder_rgb_b_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the green channel. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    rgb_g_view() {
        const ret = wasm.splattiledecoder_rgb_g_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the red channel. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    rgb_r_view() {
        const ret = wasm.splattiledecoder_rgb_r_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of rotation component a. See [`SplatTileDecoder::x_view`].
     * @returns {Int16Array}
     */
    rot_a_view() {
        const ret = wasm.splattiledecoder_rot_a_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of rotation component b. See [`SplatTileDecoder::x_view`].
     * @returns {Int16Array}
     */
    rot_b_view() {
        const ret = wasm.splattiledecoder_rot_b_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of rotation component c. See [`SplatTileDecoder::x_view`].
     * @returns {Int16Array}
     */
    rot_c_view() {
        const ret = wasm.splattiledecoder_rot_c_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `rot_idx`. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    rot_idx_view() {
        const ret = wasm.splattiledecoder_rot_idx_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the x scale. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    scale_x_view() {
        const ret = wasm.splattiledecoder_scale_x_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the y scale. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    scale_y_view() {
        const ret = wasm.splattiledecoder_scale_y_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of the z scale. See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array}
     */
    scale_z_view() {
        const ret = wasm.splattiledecoder_scale_z_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of SH band 1 (`n × 9`). See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    sh1_view() {
        const ret = wasm.splattiledecoder_sh1_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of SH band 2 (`n × 15`). See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    sh2_view() {
        const ret = wasm.splattiledecoder_sh2_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of SH band 3 (`n × 21`). See [`SplatTileDecoder::x_view`].
     * @returns {Uint8Array | undefined}
     */
    sh3_view() {
        const ret = wasm.splattiledecoder_sh3_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * SH degree of the last decoded tile (0 when it carries no SH).
     * @returns {number}
     */
    get sh_degree() {
        const ret = wasm.splattiledecoder_sh_degree(this.__wbg_ptr);
        return ret;
    }
    /**
     * Zero-copy view of `x`. Valid until the next `decode` on this decoder,
     * or until wasm memory grows. See [`PointTileDecoder::x_view`].
     * @returns {Int32Array}
     */
    x_view() {
        const ret = wasm.splattiledecoder_x_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `y`. See [`SplatTileDecoder::x_view`].
     * @returns {Int32Array}
     */
    y_view() {
        const ret = wasm.splattiledecoder_y_view(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Zero-copy view of `z`. See [`SplatTileDecoder::x_view`].
     * @returns {Int32Array}
     */
    z_view() {
        const ret = wasm.splattiledecoder_z_view(this.__wbg_ptr);
        return takeObject(ret);
    }
}
if (Symbol.dispose) SplatTileDecoder.prototype[Symbol.dispose] = SplatTileDecoder.prototype.free;

/**
 * @param {number} num_threads
 * @returns {Promise<any>}
 */
export function initThreadPool(num_threads) {
    const ret = wasm.initThreadPool(num_threads);
    return takeObject(ret);
}

export class wbg_rayon_PoolBuilder {
    static __wrap(ptr) {
        const obj = Object.create(wbg_rayon_PoolBuilder.prototype);
        obj.__wbg_ptr = ptr;
        wbg_rayon_PoolBuilderFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        wbg_rayon_PoolBuilderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wbg_rayon_poolbuilder_free(ptr, 0);
    }
    build() {
        wasm.wbg_rayon_poolbuilder_build(this.__wbg_ptr);
    }
    /**
     * @returns {number}
     */
    numThreads() {
        const ret = wasm.wbg_rayon_poolbuilder_numThreads(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    receiver() {
        const ret = wasm.wbg_rayon_poolbuilder_receiver(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) wbg_rayon_PoolBuilder.prototype[Symbol.dispose] = wbg_rayon_PoolBuilder.prototype.free;

/**
 * @param {number} receiver
 */
export function wbg_rayon_start_worker(receiver) {
    wasm.wbg_rayon_start_worker(receiver);
}
function __wbg_get_imports(memory) {
    const import0 = {
        __proto__: null,
        __wbg_Error_ef53bc310eb298a0: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return addHeapObject(ret);
        },
        __wbg___wbindgen_is_undefined_67b456be8673d3d7: function(arg0) {
            const ret = getObject(arg0) === undefined;
            return ret;
        },
        __wbg___wbindgen_memory_fbc4c3e30b409f08: function() {
            const ret = wasm.memory;
            return addHeapObject(ret);
        },
        __wbg___wbindgen_module_5dcc25d553a4424f: function() {
            const ret = wasmModule;
            return addHeapObject(ret);
        },
        __wbg___wbindgen_throw_1506f2235d1bdba0: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_instanceof_Window_e093be59ee9a8e14: function(arg0) {
            let result;
            try {
                result = getObject(arg0) instanceof Window;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_length_27cfc5149a8eb2e7: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_280688879ee7deb5: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_4a591ecaa01354d9: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_5c5481313a7ae148: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_7abca14930109c1c: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_85f11d57c87aab8f: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_new_from_slice_3c93d0bc613de8f0: function(arg0, arg1) {
            const ret = new Float64Array(getArrayF64FromWasm0(arg0, arg1));
            return addHeapObject(ret);
        },
        __wbg_new_with_length_1eb3643ef8ff666a: function(arg0) {
            const ret = new Int32Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_new_with_length_21806dff02ad1c3e: function(arg0) {
            const ret = new Uint32Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_new_with_length_36a4998e27b014c5: function(arg0) {
            const ret = new Uint8Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_new_with_length_7d20818cf1afe359: function(arg0) {
            const ret = new Float32Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_new_with_length_8f9278dbad0d5670: function(arg0) {
            const ret = new Uint16Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_new_with_length_9ac6a9917b8558cb: function(arg0) {
            const ret = new Int16Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_set_190f84efe1abf2cc: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayU32FromWasm0(arg1, arg2));
        },
        __wbg_set_29c99a8aac1c01e5: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayU8FromWasm0(arg1, arg2));
        },
        __wbg_set_31da7b152de5161c: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayI16FromWasm0(arg1, arg2));
        },
        __wbg_set_a07c3b8b72f558d3: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayU16FromWasm0(arg1, arg2));
        },
        __wbg_set_ad3bde048c79fe2b: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayI32FromWasm0(arg1, arg2));
        },
        __wbg_set_bd7b6300364788fc: function(arg0, arg1, arg2) {
            getObject(arg0).set(getArrayF32FromWasm0(arg1, arg2));
        },
        __wbg_set_index_88b4ef962117fc1b: function(arg0, arg1, arg2) {
            getObject(arg0)[arg1 >>> 0] = arg2 >>> 0;
        },
        __wbg_startWorkers_8b582d57e92bd2d4: function(arg0, arg1, arg2) {
            const ret = startWorkers(takeObject(arg0), takeObject(arg1), wbg_rayon_PoolBuilder.__wrap(arg2));
            return addHeapObject(ret);
        },
        __wbg_static_accessor_GLOBAL_9d53f2689e622ca1: function() {
            const ret = typeof global === 'undefined' ? null : global;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_GLOBAL_THIS_a1a35cec07001a8a: function() {
            const ret = typeof globalThis === 'undefined' ? null : globalThis;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_SELF_4c59f6c7ea29a144: function() {
            const ret = typeof self === 'undefined' ? null : self;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_WINDOW_e70ae9f2eb052253: function() {
            const ret = typeof window === 'undefined' ? null : window;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(I16)) -> NamedExternref("Int16Array")`.
            const ret = getArrayI16FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(I32)) -> NamedExternref("Int32Array")`.
            const ret = getArrayI32FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(I64)) -> NamedExternref("BigInt64Array")`.
            const ret = getArrayI64FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000004: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U16)) -> NamedExternref("Uint16Array")`.
            const ret = getArrayU16FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000005: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
            const ret = getArrayU8FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000006: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_object_clone_ref: function(arg0) {
            const ret = getObject(arg0);
            return addHeapObject(ret);
        },
        __wbindgen_object_drop_ref: function(arg0) {
            takeObject(arg0);
        },
        memory: memory || new WebAssembly.Memory({initial:18,maximum:4096,shared:true}),
    };
    return {
        __proto__: null,
        "./bvc_wasm_bg.js": import0,
    };
}

const BvcFileFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_bvcfile_free(ptr, 1));
const GltfPointCloudFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_gltfpointcloud_free(ptr, 1));
const GltfSplatCloudFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_gltfsplatcloud_free(ptr, 1));
const PointTileFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_pointtile_free(ptr, 1));
const PointTileDecoderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_pointtiledecoder_free(ptr, 1));
const QueryFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_query_free(ptr, 1));
const SplatTileFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_splattile_free(ptr, 1));
const SplatTileDecoderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_splattiledecoder_free(ptr, 1));
const wbg_rayon_PoolBuilderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wbg_rayon_poolbuilder_free(ptr, 1));

function addHeapObject(obj) {
    if (heap_next === heap.length) heap.push(heap.length + 1);
    const idx = heap_next;
    heap_next = heap[idx];

    heap[idx] = obj;
    return idx;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

function dropObject(idx) {
    if (idx < 1028) return;
    heap[idx] = heap_next;
    heap_next = idx;
}

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayI16FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayI64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getBigInt64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(takeObject(mem.getUint32(i, true)));
    }
    return result;
}

function getArrayU16FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedBigInt64ArrayMemory0 = null;
function getBigInt64ArrayMemory0() {
    if (cachedBigInt64ArrayMemory0 === null || cachedBigInt64ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedBigInt64ArrayMemory0 = new BigInt64Array(wasm.memory.buffer);
    }
    return cachedBigInt64ArrayMemory0;
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer !== wasm.memory.buffer) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

let cachedInt16ArrayMemory0 = null;
function getInt16ArrayMemory0() {
    if (cachedInt16ArrayMemory0 === null || cachedInt16ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedInt16ArrayMemory0 = new Int16Array(wasm.memory.buffer);
    }
    return cachedInt16ArrayMemory0;
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint16ArrayMemory0 = null;
function getUint16ArrayMemory0() {
    if (cachedUint16ArrayMemory0 === null || cachedUint16ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedUint16ArrayMemory0 = new Uint16Array(wasm.memory.buffer);
    }
    return cachedUint16ArrayMemory0;
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.buffer !== wasm.memory.buffer) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function getObject(idx) { return heap[idx]; }

let heap = new Array(1024).fill(undefined);
heap.push(undefined, null, true, false);

let heap_next = heap.length;

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray16ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 2, 2) >>> 0;
    getUint16ArrayMemory0().set(arg, ptr / 2);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeObject(idx) {
    const ret = getObject(idx);
    dropObject(idx);
    return ret;
}

let cachedTextDecoder = (typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { ignoreBOM: true, fatal: true }) : undefined);
if (cachedTextDecoder) cachedTextDecoder.decode();

const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().slice(ptr, ptr + len));
}

const cachedTextEncoder = (typeof TextEncoder !== 'undefined' ? new TextEncoder() : undefined);

if (cachedTextEncoder) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module, thread_stack_size) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedBigInt64ArrayMemory0 = null;
    cachedDataViewMemory0 = null;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedInt16ArrayMemory0 = null;
    cachedInt32ArrayMemory0 = null;
    cachedUint16ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    if (typeof thread_stack_size !== 'undefined' && (typeof thread_stack_size !== 'number' || thread_stack_size === 0 || thread_stack_size % 65536 !== 0)) {
        throw new Error('invalid stack size');
    }

    wasm.__wbindgen_start(thread_stack_size);
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = module.ok && expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module, memory) {
    if (wasm !== undefined) return wasm;

    let thread_stack_size
    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module, memory, thread_stack_size} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports(memory);
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module, thread_stack_size);
}

async function __wbg_init(module_or_path, memory) {
    if (wasm !== undefined) return wasm;

    let thread_stack_size
    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path, memory, thread_stack_size} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('bvc_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports(memory);

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module, thread_stack_size);
}

export { initSync, __wbg_init as default };
