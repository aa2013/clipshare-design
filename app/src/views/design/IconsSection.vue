<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 07 图标：从注入的雪碧图读取全量；Material Symbols 可检索，品牌标按品牌色着色 */
const { t } = useI18n();

interface SpriteIcon {
  id: string;
  name: string;
}

const materials = ref<SpriteIcon[]>([]);
const brands = ref<SpriteIcon[]>([]);
const query = ref('');

onMounted(() => {
  const symbols = document.querySelectorAll('#cs-icon-sprite symbol');
  const mats: SpriteIcon[] = [];
  const brands_: SpriteIcon[] = [];
  symbols.forEach((sym) => {
    const id = sym.id;
    if (id.startsWith('i-')) {
      mats.push({ id, name: id.slice(2) });
    } else if (id.startsWith('b-')) {
      brands_.push({ id, name: id.slice(2) });
    }
  });
  materials.value = mats;
  brands.value = brands_;
});

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return materials.value;
  return materials.value.filter((m) => m.name.includes(q));
});
</script>

<template>
  <DsSection id="icons" no="07" :title="t('ds.sec.icons')" :note="t('ds.note.icons')">
    <div class="card">
      <label class="icon-search">
        <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
        <input v-model="query" type="text" :placeholder="t('ds.icons.ph')" autocomplete="off" />
      </label>
      <div class="icon-grid">
        <div v-for="icon in filtered" :key="icon.id" class="icon-cell" :data-name="icon.name">
          <svg class="icon" aria-hidden="true"><use :href="`#${icon.id}`" /></svg>
          <span>{{ icon.name }}</span>
        </div>
      </div>
      <div class="brand-row">
        <div v-for="brand in brands" :key="brand.id" class="brand-cell">
          <svg class="icon" :class="`bc-${brand.name}`" aria-hidden="true"><use :href="`#${brand.id}`" /></svg>
          <span class="name">{{ brand.name }}</span>
        </div>
      </div>
    </div>
  </DsSection>
</template>
