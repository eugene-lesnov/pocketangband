#!/usr/bin/env bash
set -euo pipefail

project_dir=$(cd -- "$(dirname -- "$0")" && pwd)
output_dir=${2:-"$project_dir/dist"}
[[ $output_dir = /* ]] || output_dir="$PWD/$output_dir"
source "$project_dir/engine/versions.sh"
angband_web_patch_date=2026-12-28
angband_explore_patch_date=2026-12-23

pocketangband_version=${3:-dev}
if [[ -z ${3:-} && -f "$project_dir/VERSION" ]]; then
    pocketangband_version=$(<"$project_dir/VERSION")
fi
if [[ $pocketangband_version != dev && ! $pocketangband_version =~ ^nightly-[0-9a-f]{12}$ &&
      ! $pocketangband_version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*)?$ ]]; then
    printf 'Invalid PocketAngband version: %s\n' "$pocketangband_version" >&2
    exit 1
fi

if [[ -L $output_dir ]] || [[ -e $output_dir && ( ! -d $output_dir || -n $(ls -A -- "$output_dir") ) ]]; then
    printf 'Choose an empty build output directory: %s\n' "$output_dir" >&2
    exit 1
fi

if ! command -v emcc >/dev/null || [[ $(emcc -dumpversion 2>/dev/null) != "$emscripten_version" ]]; then
    if [[ -z ${POCKETANGBAND_BUILD_CONTAINER:-} ]] && command -v docker >/dev/null; then
        exec docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp \
            -e POCKETANGBAND_BUILD_CONTAINER=1 \
            -v "$project_dir":"$project_dir" -w "$project_dir" \
            "emscripten/emsdk:$emscripten_version" bash "$project_dir/build.sh" "$@"
    fi
    printf 'Activate Emscripten %s before building PocketAngband.\n' "$emscripten_version" >&2
    exit 1
fi
emscripten_dir=$(em-config EMSCRIPTEN_ROOT)

build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
source_dir="$build_dir/pocketangband-source"
mkdir -p "$source_dir"/{.github/workflows,angband,deploy,engine,web,emscripten}
cp "$project_dir"/{build.sh,COPYING,ATTRIBUTION.md} "$source_dir/"
cp "$project_dir"/.github/workflows/pages.yml "$source_dir/.github/workflows/"
cp "$project_dir"/deploy/release.py "$source_dir/deploy/"
cp "$project_dir"/engine/{angband-web.patch,angband-explore.patch,main-web.c,versions.sh} "$source_dir/engine/"
cp -a "$project_dir"/web/. "$source_dir/web/"
printf '%s\n' "$pocketangband_version" > "$source_dir/VERSION"

angband_cache=${POCKETANGBAND_ANGBAND_CACHE:-"$project_dir/.cache/angband"}

if [[ -z ${1:-} && -f "$project_dir/angband/docs/copying.rst" ]]; then
    cp -R "$project_dir/angband/." "$source_dir/angband/"
else
    if [[ -n ${1:-} ]]; then
        angband_repo=$1
    else
        angband_repo=$angband_cache
        if [[ -e $angband_repo && ! -d $angband_repo/.git ]]; then
            printf 'Angband cache is not a git repository: %s\n' "$angband_repo" >&2
            exit 1
        fi
        if [[ ! -d $angband_repo/.git ]]; then
            mkdir -p "$(dirname -- "$angband_repo")"
            git clone --depth 1 --single-branch --branch "$angband_version" --no-checkout \
                https://github.com/angband/angband.git "$angband_repo"
        elif ! git -C "$angband_repo" cat-file -e "$angband_revision^{commit}" 2>/dev/null; then
            git -C "$angband_repo" fetch --depth 1 origin \
                "refs/tags/$angband_version:refs/tags/$angband_version"
        fi
        downloaded_revision=$(git -C "$angband_repo" rev-parse --verify "refs/tags/$angband_version^{commit}")
        if [[ $downloaded_revision != "$angband_revision" ]]; then
            printf 'Angband tag %s points to %s; expected %s.\n' \
                "$angband_version" "$downloaded_revision" "$angband_revision" >&2
            exit 1
        fi
    fi
    git -C "$angband_repo" archive "$angband_revision" -- \
        ':(glob)src/*.c' ':(glob)src/*.h' src/Makefile.src src/Makefile.inc ':!src/main-*.c' ':!src/snd-sdl.c' \
        ':(glob)lib/gamedata/*.txt' ':(glob)lib/customize/*.prf' \
        ':(glob)lib/screens/*.txt' ':(glob)lib/help/*.txt' lib/tiles/list.txt \
        ':(glob)lib/tiles/'{old,adam-bolt,gervais}'/*.prf' \
        lib/tiles/{old/8x8,adam-bolt/16x16,gervais/32x32}.png docs/{copying,command,option,playing}.rst \
        | tar -xf - -C "$source_dir/angband"

    (
        cd -- "$source_dir/angband"
        patches=("$source_dir"/engine/angband-{explore,web}.patch)
        for patch in "${patches[@]}"; do git apply "$patch"; done
        declare -A reasons=() dates=()
        for patch in "${patches[@]}"; do
            if [[ $patch == */angband-explore.patch ]]; then
                reason="continuous exploration"
                patch_date=$angband_explore_patch_date
            else
                reason="the WebAssembly port"
                patch_date=$angband_web_patch_date
            fi
            while IFS=$'\t' read -r added removed path; do
                reasons[$path]+="${reasons[$path]:+ and }$reason"
                if [[ ${dates[$path]:-} != *"$patch_date"* ]]; then
                    dates[$path]+="${dates[$path]:+ and }$patch_date"
                fi
            done < <(git apply --numstat "$patch")
        done
        for path in "${!reasons[@]}"; do
            notice="Modified by PocketAngband on ${dates[$path]} for ${reasons[$path]}."
            case "$path" in
                src/Makefile.inc|lib/gamedata/*.txt) printf '# %s\n\n' "$notice" > "$path.noticed" ;;
                src/*) printf '/* %s */\n\n' "$notice" > "$path.noticed" ;;
                docs/*) printf '.. %s\n\n' "$notice" > "$path.noticed" ;;
                lib/help/*) printf '\n%s\n' "$notice" >> "$path"; continue ;;
            esac
            cat "$path" >> "$path.noticed"
            mv -- "$path.noticed" "$path"
        done
    )
fi

cp "$emscripten_dir/LICENSE" "$source_dir/emscripten/LICENSE"
cp "$emscripten_dir/AUTHORS" "$source_dir/emscripten/AUTHORS"
cp "$emscripten_dir/system/lib/libc/musl/COPYRIGHT" "$source_dir/emscripten/musl-COPYRIGHT"
cp "$emscripten_dir/system/lib/compiler-rt/LICENSE.TXT" "$source_dir/emscripten/compiler-rt-LICENSE.TXT"
cp "$emscripten_dir/system/lib/dlmalloc.c" "$source_dir/emscripten/dlmalloc.c"

cd -- "$build_dir"
tar --format=gnu --sort=name --mtime=@0 --numeric-owner --owner=0 --group=0 \
    --mode='u+rw,go+r,go-w,a+X' -cf - pocketangband-source | gzip -n > source.tar.gz

mkdir site
cp "$source_dir"/web/* site/
sed -i "s/__POCKETANGBAND_VERSION__/$pocketangband_version/" site/licenses.html
display_version=$pocketangband_version
profile_name=pocketangband
if [[ $pocketangband_version == nightly-* ]]; then
    display_version=Nightly
    profile_name=pocketangband-nightly
    sed -i -e 's@"/pocketangband"@"/pocketangband/nightly/"@' \
        -e 's/"PocketAngband"/"PocketAngband Nightly"/' site/manifest.webmanifest
    sed -i -e 's@<title>PocketAngband</title>@<title>PocketAngband Nightly</title>@' \
        -e 's@id="view-title">PocketAngband</h2>@id="view-title">PocketAngband Nightly</h2>@' site/index.html
fi
sed -i "s/__POCKETANGBAND_DISPLAY_VERSION__/$display_version/" site/index.html
sed -i "s/__POCKETANGBAND_PROFILE__/$profile_name/" site/{engine-worker,terminal,theme}.js
cp "$source_dir/COPYING" site/gpl-2.0.txt
cp "$source_dir/emscripten/LICENSE" site/emscripten-license.txt
cp "$source_dir/emscripten/AUTHORS" site/emscripten-authors.txt
cp "$source_dir/emscripten/musl-COPYRIGHT" site/musl-copyright.txt
cp "$source_dir/emscripten/compiler-rt-LICENSE.TXT" site/compiler-rt-license.txt

cd -- "$source_dir/angband"
cp "$source_dir/engine/main-web.c" src/main-web.c
cp docs/copying.rst "$build_dir/site/angband-copying.txt"
sed -i '/^name:4:/,$d' lib/tiles/list.txt
mv lib/tiles/old/8x8.png "$build_dir/site/original-tiles.png"
mv lib/tiles/adam-bolt/16x16.png "$build_dir/site/adam-bolt.png"
mv lib/tiles/gervais/32x32.png "$build_dir/site/gervais.png"

object_list=$(make -s --no-print-directory -f src/Makefile.src -f - pocketangband_objects <<'MAKE'
pocketangband_objects:
	@printf '%s\n' '$(filter-out borg/%,$(ANGFILES) $(ZFILES))'
MAKE
)
read -r -a objects <<< "$object_list"
sources=("${objects[@]/%.o/.c}")
sources=("${sources[@]/#/src/}")

emcc -O2 -Isrc -DBUILD_ID="$angband_version" \
    -DPRIVATE_USER_PATH="\"/$profile_name-profile\"" -DUSE_PRIVATE_PATHS \
    -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=worker -sEXIT_RUNTIME=1 \
    -sASYNCIFY -sASYNCIFY_STACK_SIZE=65536 -sALLOW_MEMORY_GROWTH \
    -sINVOKE_RUN=0 -sEXPORTED_RUNTIME_METHODS=FS,IDBFS,callMain,Asyncify -lidbfs.js \
    -sEMIT_EMSCRIPTEN_LICENSE=1 --preload-file lib@/lib \
    "${sources[@]}" src/main.c src/main-web.c -o angband.js

cp angband.js angband.wasm angband.data "$build_dir/site/"
python3 "$source_dir/deploy/release.py" pack "$build_dir/site" "$build_dir/source.tar.gz" "$output_dir" "$pocketangband_version"
