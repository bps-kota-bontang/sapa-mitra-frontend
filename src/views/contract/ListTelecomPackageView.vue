<template>
  <div class="telecom-page">
    <div class="toolbar">
      <div class="period-controls">
        <span>Periode</span>
        <el-select v-model="periodSelected" class="period-select" placeholder="Semua Periode" clearable>
          <el-option v-for="item in periods" :key="item.value" :label="item.text" :value="item.value" />
        </el-select>
        <el-button @click="fetchData">Muat Ulang</el-button>
      </div>
      <el-input v-model="search" class="search-input" placeholder="Cari kegiatan atau mitra" clearable />
    </div>

    <el-divider />
    <el-table :data="paginatedRows" row-key="id" v-loading="loading" style="width: 100%; margin-bottom: 20px">
      <el-table-column type="expand">
        <template #default="scope">
          <el-table :data="scope.row.partners" border>
            <el-table-column type="index" label="No" width="60" />
            <el-table-column prop="name" label="Nama Mitra" />
            <el-table-column prop="phoneNumber" label="Nomor HP">
              <template #default="partnerScope">
                {{ partnerScope.row.phoneNumber || "-" }}
              </template>
            </el-table-column>
            <el-table-column v-if="canManagePartners" label="Aksi" width="100">
              <template #default="partnerScope">
                <el-button link type="primary" @click="openPhoneNumberDialog(partnerScope.row)">
                  Edit
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>
      </el-table-column>
      <el-table-column type="index" label="No" width="60" />
      <el-table-column prop="period" label="Periode" sortable />
      <el-table-column prop="name" label="Kegiatan" sortable />
      <el-table-column label="Nilai Paket Data/Pulsa" width="220">
        <template #default="scope">
          <template v-if="scope.row.telecomValue != null">
            Rp {{ formatCurrency(scope.row.telecomValue) }}
          </template>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="Jumlah Mitra" width="130">
        <template #default="scope">
          {{ scope.row.partners.length }}
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="Tidak ada data paket data/pulsa" />
      </template>
    </el-table>

    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :page-sizes="[10, 25, 50, 100]"
      :total="filteredRows.length"
      layout="total, sizes, prev, pager, next, jumper"
      class="pagination"
    />
    <el-dialog v-model="phoneNumberDialogVisible" title="Ubah Nomor HP Mitra" width="420px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="Nomor HP">
          <el-input
            v-model="phoneNumberDraft"
            type="tel"
            placeholder="Masukkan nomor HP"
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="savingPhoneNumber" @click="phoneNumberDialogVisible = false">
          Batal
        </el-button>
        <el-button type="primary" :loading="savingPhoneNumber" @click="savePhoneNumber">
          Simpan
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { ElNotification } from "element-plus";
import { getContracts } from "@/api/contractApi";
import { updatePartner } from "@/api/partnerApi";
import type { Contract } from "@/types/contract";
import { generatePeriods } from "@/utils/date";
import { useUserStore } from "@/stores/user";
import { formatCurrency } from "@/utils/currency";

type TelecomParticipant = {
  partnerId: string;
  name: string;
  nik: string;
  phoneNumber: string | null;
};

type TelecomActivityRow = {
  id: string;
  period: string;
  name: string;
  telecomValue: number | null;
  partners: TelecomParticipant[];
};

const periods = generatePeriods();
const periodSelected = ref("");
const search = ref("");
const contracts = ref<Contract[]>([]);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const profile = useUserStore();
const canManagePartners = computed(() => ["TU", "IPDS"].includes(profile.team));
const phoneNumberDialogVisible = ref(false);
const savingPhoneNumber = ref(false);
const selectedPartner = ref<TelecomParticipant | null>(null);
const phoneNumberDraft = ref("");

const activityRows = computed<TelecomActivityRow[]>(() => {
  const grouped = new Map<string, TelecomActivityRow>();

  for (const contract of contracts.value) {
    for (const activity of contract.activities) {
      if (!activity.hasTelecom) continue;

      const activityId = String(activity._id);
      const id = `${contract.period}:${activityId}`;
      let row = grouped.get(id);

      if (!row) {
        row = {
          id,
          period: contract.period,
          name: activity.name,
          telecomValue: activity.telecomValue ?? null,
          partners: [],
        };
        grouped.set(id, row);
      }

      if (!row.partners.some((partner) => partner.nik === contract.partner.nik)) {
        row.partners.push({
          partnerId: String(contract.partner._id),
          name: contract.partner.name,
          nik: contract.partner.nik,
          phoneNumber: contract.partner.phoneNumber ?? null,
        });
      }
    }
  }

  return [...grouped.values()]
    .map((row) => ({
      ...row,
      partners: row.partners.sort((a, b) => a.name.localeCompare(b.name, "id-ID")),
    }))
    .sort((a, b) => b.period.localeCompare(a.period) || a.name.localeCompare(b.name, "id-ID"));
});

const filteredRows = computed(() => {
  let rows = activityRows.value;
  if (periodSelected.value) {
    rows = rows.filter((row) => row.period === periodSelected.value);
  }

  const query = search.value.trim().toLocaleLowerCase("id-ID");
  if (!query) return rows;

  return rows.filter((row) =>
    [
      row.period,
      row.name,
      ...row.partners.flatMap((partner) => [
        partner.name,
        partner.phoneNumber ?? "",
      ]),
    ]
      .some((value) => value.toLocaleLowerCase("id-ID").includes(query))
  );
});

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

const openPhoneNumberDialog = (partner: TelecomParticipant) => {
  selectedPartner.value = partner;
  phoneNumberDraft.value = partner.phoneNumber ?? "";
  phoneNumberDialogVisible.value = true;
};

const savePhoneNumber = async () => {
  if (!selectedPartner.value || savingPhoneNumber.value) return;

  savingPhoneNumber.value = true;
  const phoneNumber = phoneNumberDraft.value.trim() || null;

  try {
    await updatePartner(selectedPartner.value.partnerId, { phoneNumber });

    contracts.value = contracts.value.map((contract) =>
      String(contract.partner._id) === selectedPartner.value?.partnerId
        ? {
            ...contract,
            partner: { ...contract.partner, phoneNumber },
          }
        : contract,
    );
    selectedPartner.value.phoneNumber = phoneNumber;
    phoneNumberDialogVisible.value = false;
    ElNotification({
      title: "Berhasil",
      message: "Nomor HP Mitra dan kontrak berhasil diperbarui",
      type: "success",
    });
  } catch (error) {
    ElNotification({
      title: "Gagal mengubah nomor HP",
      message: error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan nomor HP",
      type: "error",
    });
  } finally {
    savingPhoneNumber.value = false;
  }
};

const fetchData = async () => {
  loading.value = true;
  try {
    contracts.value = await getContracts("");
    currentPage.value = 1;
  } catch (error) {
    ElNotification({
      title: "Gagal memuat data",
      message: error instanceof Error ? error.message : "Terjadi kesalahan saat memuat data paket data/pulsa",
      type: "error",
    });
  } finally {
    loading.value = false;
  }
};

watch([periodSelected, search], () => {
  currentPage.value = 1;
});

onMounted(fetchData);
</script>

<style scoped>
.telecom-page {
  min-width: 0;
}

.toolbar,
.period-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toolbar {
  justify-content: space-between;
}

.period-select {
  width: 220px;
}

.search-input {
  max-width: 320px;
}

.pagination {
  margin-top: 20px;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .period-controls {
    flex-wrap: wrap;
  }

  .period-select,
  .search-input {
    flex: 1;
    min-width: 150px;
  }
}
</style>
