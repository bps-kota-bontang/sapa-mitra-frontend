<template>
  <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-width="auto" label-position="top">
    <el-form-item required label="Kegiatan" prop="activity.activityId">
      <el-select v-model="form.activity.activityId" placeholder="Pilih Nama Kegiatan" clearable filterable>
        <el-option v-for="activity in activities" :key="activity._id" :label="activity.name" :value="activity._id">
          <span style="float: left">{{ activity.name }}</span>
          <span style="
              float: right;
              color: var(--el-text-color-secondary);
              font-size: 13px;
            ">
            {{ activity.code }}
          </span>
        </el-option>
      </el-select>
    </el-form-item>
    <el-form-item required label="Periode" prop="contract.period">
      <el-select v-model="form.contract.period" placeholder="Pilih Periode SPK" clearable filterable>
        <el-option v-for="item in periods" :key="item.value" :label="item.text" :value="item.value" />
      </el-select>
    </el-form-item>

    <el-form-item required label="Tanggal Mulai" prop="activity.startDate">
      <el-col>
        <el-date-picker v-model="form.activity.startDate" type="date" placeholder="Pilih Tanggal Mulai"
          :default-value="formatPeriodDate(form.contract.period)" />
      </el-col>
    </el-form-item>
    <el-form-item required label="Tanggal Selesai" prop="activity.endDate">
      <el-col>
        <el-date-picker v-model="form.activity.endDate" type="date" placeholder="Pilih Tanggal Selesai"
          :default-value="formatPeriodDate(form.contract.period)" />
      </el-col>
    </el-form-item>

    <el-form-item required label="Rate" prop="activity.rate">
      <el-input :formatter="formatNumber" :parser="formatParserNumber" v-model="form.activity.rate"
        placeholder="Masukkan Rate" />
    </el-form-item>

    <el-form-item required label="Paket Data/Pulsa" prop="activity.hasTelecom">
      <el-switch v-model="form.activity.hasTelecom" :active-value="true" :inactive-value="false" active-text="Ya"
        inactive-text="Tidak" />
    </el-form-item>
    <el-form-item label="Nilai Paket Data/Pulsa (Rp)" prop="activity.telecomValue">
      <el-input v-model="form.activity.telecomValue" :formatter="formatNumber" :parser="formatParserNumber"
        :disabled="!form.activity.hasTelecom" placeholder="Masukkan Nilai Paket Data/Pulsa" />
    </el-form-item>

    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>Daftar Mitra</span>
        </div>
      </template>
      <div style="display: flex; flex-wrap: wrap; gap: 20px">
        <FormContractPartnerItem v-for="(partner, index) in form.partners" :key="index" :partners="partners"
          :index="index" :partner="partner" @remove="removePartner(index)" />
      </div>

      <template #footer>
        <div style="gap:10px; display: flex;">
          <el-button type="warning" :disabled="!form.activity.activityId || !form.contract.period"
            @click="syncContract()">Sinkronisasi Data SPK</el-button>
          <el-button type="primary" @click="addPartner">Tambah Mitra</el-button>
          <el-upload ref="fileInput" :limit="1" :show-file-list="false" action="#" accept="text/csv"
            :auto-upload="false" :on-change="handleFileChange">
            <el-button>
              Impor Mitra
            </el-button>
          </el-upload>
          <el-button type="success" @click="downloadMasterPartner()">Unduh Master Data Mitra</el-button>
          <el-button @click="downloadTemplateImportPartner()">Template Impor Mitra</el-button>
        </div>
      </template>
    </el-card>
    <el-form-item required style="margin-top: 20px">
      <el-button @click="submit(formRef)" type="primary">{{ isSynced ? 'Perbarui' : 'Buat' }}</el-button>
      <el-button @click="reset(formRef)">Bersihkan</el-button>
    </el-form-item>
  </el-form>
</template>

<script lang="ts" setup>
import Papa from "papaparse";
import { ref, reactive, onMounted, watch } from "vue";
import FormContractPartnerItem from "@/components/contract/FormContractPartnerItem.vue";
import { formatDateOriginal, formatPeriodDate, generatePeriods } from "@/utils/date";
import { createContract, downloadTemplatePartner, getContractActivityDetail } from "@/api/contractApi";
import { ElNotification, type FormInstance, type FormRules, type UploadFile, type UploadFiles, type UploadInstance } from "element-plus";
import { getActivities } from "@/api/activityApi";
import { getPartners, downloadPartners } from "@/api/partnerApi";
import { formatNumber, formatParserNumber } from "@/utils/currency";
import { useRoute } from "vue-router";

const route = useRoute();
const currentYear = new Date().getFullYear();
const formRef = ref<FormInstance>();
const fileInput = ref<UploadInstance>();
const rules = reactive<FormRules<any>>({
  "activity.activityId": [
    {
      required: true,
      message: "Nama kegiatan perlu terisi",
      trigger: "change",
    },
  ],
  "activity.startDate": [
    {
      required: true,
      message: "Tanggal mulai perlu terisi",
      trigger: "change",
    },
  ],
  "activity.endDate": [
    {
      required: true,
      message: "Tanggal selesai perlu terisi",
      trigger: "change",
    },
  ],
  "activity.rate": [
    {
      required: true,
      message: "Rate perlu terisi",
      trigger: "blur",
    },
  ],
  "activity.hasTelecom": [
    {
      required: true,
      message: "Telekomunikasi perlu terisi",
      trigger: "change",
    },
  ],
  "contract.period": [
    {
      required: true,
      message: "Periode perlu terisi",
      trigger: "change",
    },
  ],
});

const initialState = {
  activity: {
    activityId: "",
    startDate: "",
    endDate: "",
    rate: "",
    hasTelecom: false,
    telecomValue: 0,
  },
  contract: {
    period: "",
  },
  partners: [
    {
      partnerId: "",
      volume: "",
    },
  ],
};

const activities = ref<any[]>([]);
const partners = ref<any[]>([]);
const loading = ref(false);
const isSynced = ref(false);
const form = reactive({ ...initialState });

watch(
  () => [form.activity.activityId, form.contract.period],
  () => {
    isSynced.value = false;
  }
);

const reset = (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  formEl.resetFields();
};

const submit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;

  formEl.validate(async (valid) => {
    loading.value = true;

    if (!valid) {
      loading.value = false;
      return;
    }

    const modifiedActivity = {
      ...form.activity,
      startDate: formatDateOriginal(form.activity.startDate),
      endDate: formatDateOriginal(form.activity.endDate),
    };

    const payload = {
      ...form,
      activity: modifiedActivity,
    };

    try {
      const { data, message } = await createContract(payload, "activity");

      await showNotification("Success", message, "success");

      for await (const contract of data) {

        const hasSpecial = contract.activities.some((activity: { isSpecial: any; }) => activity.isSpecial);

        if (contract.isExceeded && !hasSpecial) {
          ElNotification({
            title: "Warning",
            message: `${contract.partner.name}'s contract in the ${contract.period} period exceeded the limit`,
            type: "warning",
            duration: 0,
          });
        }
      }

      if (formRef.value) {
        formRef.value.resetFields();
      }
    } catch (e) {
      if (e instanceof Error) {
        await showNotification("Error", e.message, "error");
      }
    } finally {
      loading.value = false;
    }
  });
};

const addPartner = () => {
  form.partners.push({
    partnerId: "",
    volume: "",
  });
};

const handleFileChange = async (uploadFile: UploadFile, uploadFiles: UploadFiles) => {
  const raw = await uploadFile.raw?.text();

  if (!raw) return

  var result = Papa.parse(raw, {
    header: true
  });

  result.data.forEach((rawPartner: any) => {
    const partner = partners.value.find(item => item.nik == rawPartner.nik);

    if (!partner) return

    form.partners.push({
      partnerId: partner._id,
      volume: rawPartner.volume,
    });
  });

  fileInput.value?.clearFiles()
}

const syncContract = async () => {
  loading.value = true;

  try {
    const data = await getContractActivityDetail(form.activity.activityId, form.contract.period);

    form.activity.startDate = data.activity.startDate;
    form.activity.endDate = data.activity.endDate;
    form.activity.rate = String(data.activity.rate);
    form.activity.hasTelecom = data.activity.hasTelecom;
    form.activity.telecomValue = data.activity.telecomValue ?? 0;
    form.partners = data.partners.map((item: any) => ({
      partnerId: item.partnerId,
      volume: String(item.volume),
    }));
    isSynced.value = true;

    showNotification("Success", "Data SPK berhasil disinkronkan, silakan ubah lalu simpan", "success");

    if (!data.consistent) {
      ElNotification({
        title: "Warning",
        message: "Rate, tanggal, status paket data, atau nilainya berbeda antar mitra. Nilai mitra pertama dipakai dan akan diterapkan ke semua mitra.",
        type: "warning",
        duration: 0,
      });
    }

    if (data.partners.some((item: any) => item.status === "VERIFIED")) {
      ElNotification({
        title: "Warning",
        message: "Sebagian SPK sudah diverifikasi; menyimpan perubahan akan mengembalikan statusnya menjadi belum diverifikasi.",
        type: "warning",
        duration: 0,
      });
    }
  } catch (e) {
    if (e instanceof Error) showNotification("Error", e.message, "error");
  } finally {
    loading.value = false;
  }
};

const removePartner = (index: number) => {
  form.partners.splice(index, 1);
};

const downloadMasterPartner = () => {
  const year = route.query.year?.toString() || currentYear.toString();
  downloadPartners(Number(year));
}

const downloadTemplateImportPartner = () => {
  downloadTemplatePartner()
}

const periods = generatePeriods();

const showNotification = async (title: string, message: string, type: string) => {
  ElNotification({
    title: title,
    message: message,
    type: type,
  } as any);
}

// onMounted(async () => {
//   partners.value = await getPartners(route.query.year?.toString());
//   activities.value = await getActivities(route.query.year?.toString());
// });

// watch(() => route.query.year?.toString(), getActivities, { immediate: true });

watch(
  () => route.query.year?.toString(),
  async (newYear) => {
    partners.value = await getPartners(newYear || currentYear.toString());
    activities.value = await getActivities(newYear || currentYear.toString());
  },
  { immediate: true }
);

</script>
