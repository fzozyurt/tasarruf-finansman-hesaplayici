import React, { useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import {
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  InputAdornment,
  FormControlLabel,
  Switch
} from '@mui/material';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('tr-TR').format(amount);
};

function App() {
  const [inputs, setInputs] = useState({
    totalNeed: '',
    downPayment: '',
    targetRatio: '',
    commissionRate: '7',
    commissionInstallments: '',
    salary: '',
    totalMonthlyPayment: '', // Toplam aylık ödeme tutarı
    targetDeliveryMonth: '', // Belirli bir ayda finansman almak için
    optimizePayments: true, // En erken teslim için optimize et
    excludeCommissionFromSalary: false // Komisyonu maaştan çıkarma
  });

  const [results, setResults] = useState({});
  const [editablePaymentPlan, setEditablePaymentPlan] = useState([]);
  const [tempValues, setTempValues] = useState({}); // Geçici input değerleri

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setInputs(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const calculate = () => {
    const {
      totalNeed,
      downPayment,
      targetRatio,
      commissionRate,
      commissionInstallments,
      salary,
      totalMonthlyPayment,
      targetDeliveryMonth,
      optimizePayments,
      excludeCommissionFromSalary
    } = inputs;

    const total = parseFloat(totalNeed) * 1000000;
    const down = parseFloat(downPayment) * 1000000;
    const ratio = parseFloat(targetRatio) / 100;
    const commRate = parseFloat(commissionRate) / 100;
    const commInst = parseInt(commissionInstallments);
    const sal = parseFloat(salary) * 1000;
    const userTotalPayment = parseFloat(totalMonthlyPayment) * 1000; // Kullanıcının belirlediği toplam ödeme

    if (!total || !down || !ratio || !commRate || !commInst) {
      alert('Lütfen zorunlu alanları doldurun.');
      return;
    }

    if (!sal && !userTotalPayment) {
      alert('Maaş veya Toplam Aylık Ödeme alanlarından birini doldurun.');
      return;
    }

    const targetSavings = total * ratio; // Hedef tasarruf tutarı
    const commission = total * commRate; // Toplam komisyon
    const monthlyCommission = commission / commInst; // Aylık komisyon taksiti
    
    // Aylık taksit hesaplama
    let monthlyInstallment;
    
    if (userTotalPayment) {
      // Kullanıcı toplam ödeme girdi
      if (excludeCommissionFromSalary) {
        // Komisyonu hesaba katma, tüm tutarı taksit olarak kullan
        monthlyInstallment = userTotalPayment;
      } else {
        // Komisyonu düş
        monthlyInstallment = userTotalPayment - monthlyCommission;
        if (monthlyInstallment <= 0) {
          alert('Toplam aylık ödeme komisyon taksitinden büyük olmalı.');
          return;
        }
      }
    } else {
      // Maaştan hesapla
      if (excludeCommissionFromSalary) {
        // Komisyonu maaştan çıkarma, tüm maaşı taksit olarak kullan
        monthlyInstallment = sal;
      } else {
        // Normal hesaplama - maaştan komisyonu çıkar
        const maxMonthlyPayment = sal - monthlyCommission;
        if (maxMonthlyPayment <= 0) {
          alert('Maaşınız komisyon taksitlerinden düşük. Hesaplama yapılamaz.');
          return;
        }
        monthlyInstallment = maxMonthlyPayment;
      }
    }
    
    // En erken teslim için optimize et
    if (optimizePayments) {
      // Maksimum taksit kullan (hedeften sonra azaltılabilir)
      // Bu hesaplama sonrasında tabloda otomatik optimize edilecek
    }
    
    // Hedef tasarrufa ulaşma süresi hesapla
    let monthsToTarget = 0;
    
    if (down >= targetSavings) {
      // Peşinat zaten hedefe ulaştırıyor, ama en erken 5. ay
      monthsToTarget = 5;
    } else {
      // Hedef tasarrufa ulaşmak için kaç ay gerekli
      const remainingForTarget = targetSavings - down;
      monthsToTarget = Math.ceil(remainingForTarget / monthlyInstallment);
      
      // En erken 5. ayda verilir kuralı
      if (monthsToTarget < 5) {
        monthsToTarget = 5;
      }
    }
    
    // Toplam ödeme süresi (tüm 5M ödenene kadar)
    const totalMonths = Math.ceil(total / monthlyInstallment);
    
    // Hedef tasarrufa ulaştığında alınan tutar
    const receivedAmount = total - targetSavings;
    
    const paymentPlan = [];
    let cumulativePaid = down; // Peşinat ile başla
    const financeReceivedMonth = monthsToTarget; // Finansmanın alındığı ay
    
    for (let i = 1; i <= totalMonths; i++) {
      // Komisyon her zaman tabloda görünür - sadece tasarruf taksiti hesaplaması etkilenir
      const komisyonAy = i <= commInst ? monthlyCommission : 0;
      const remainingDebt = total - cumulativePaid;
      const monthlyPayment = Math.min(monthlyInstallment, remainingDebt);
      
      cumulativePaid += monthlyPayment;
      
      // Hedef tasarrufa ulaştığımız ay ve durum belirleme
      let status = "Tasarruf dönemi";
      if (i === financeReceivedMonth && financeReceivedMonth > 0) {
        status = "🎉 Finansman alınır!";
      } else if (i > financeReceivedMonth && financeReceivedMonth > 0) {
        status = "Ödeme dönemi";
      }
      
      paymentPlan.push({
        month: i,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment, // Ham değer TextField için
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - down), // Sadece tasarruf kısmı
        paidTotal: formatCurrency(cumulativePaid), // Toplam ödenen (peşinat dahil)
        remainingDebt: formatCurrency(Math.max(0, total - cumulativePaid)),
        status: status
      });
      
      if (cumulativePaid >= total) break; // Tüm borç ödendi
    }

    const firstMonthCommission = excludeCommissionFromSalary ? 0 : monthlyCommission;
    const firstMonthPayment = monthlyInstallment + firstMonthCommission;
    const salaryRatio = sal > 0 ? (firstMonthPayment / sal * 100).toFixed(2) : '0';

    setResults({
      targetSavings: formatCurrency(targetSavings),
      receivedAmount: formatCurrency(receivedAmount),
      totalCommission: formatCurrency(commission),
      monthlyCommission: formatCurrency(monthlyCommission),
      monthsToTarget: monthsToTarget,
      totalMonths: totalMonths,
      monthlyInstallment: formatCurrency(monthlyInstallment),
      firstMonthPayment: formatCurrency(firstMonthPayment),
      salaryRatio: salaryRatio + '%',
      financeReceivedMonth: financeReceivedMonth,
      paymentPlan: paymentPlan
    });
    
    let finalPlan = [...paymentPlan];
    
    // Hedef teslim ayı belirtilmişse ona göre hesapla
    if (targetDeliveryMonth && parseInt(targetDeliveryMonth) >= 5) {
      const targetMonth = parseInt(targetDeliveryMonth);
      finalPlan = calculateForTargetMonth(targetMonth, {
        total,
        targetSavings,
        monthlyCommission,
        commInst,
        excludeCommissionFromSalary,
        sal,
        userTotalPayment
      });
      
      if (finalPlan) {
        // Hedef ay planı ile sonuçları güncelle
        const targetFinanceMonth = finalPlan.findIndex(p => p.status === "🎉 Finansman alınır!") + 1;
        
        // İlk ayın ödeme bilgilerini güncelle
        const firstMonthInstallment = finalPlan[0]?.savingsInstallmentRaw || 0;
        const firstMonthCommission = excludeCommissionFromSalary ? 0 : monthlyCommission;
        const firstMonthTotal = firstMonthInstallment + firstMonthCommission;
        const newSalaryRatio = sal > 0 ? (firstMonthTotal / sal * 100).toFixed(2) : '0';
        
        setResults(prev => ({
          ...prev,
          financeReceivedMonth: targetFinanceMonth,
          totalMonths: finalPlan.length,
          monthlyInstallment: formatCurrency(firstMonthInstallment),
          firstMonthPayment: formatCurrency(firstMonthTotal),
          salaryRatio: newSalaryRatio + '%'
        }));
      } else {
        // Hata durumunda mevcut planı kullan
        finalPlan = paymentPlan;
      }
    }
    // En erken teslim için optimize et (sadece hedef ay belirtilmemişse)
    else if (optimizePayments && !targetDeliveryMonth) {
      finalPlan = optimizeForEarliestDelivery(paymentPlan, {
        total,
        targetSavings,
        monthlyCommission,
        commInst,
        excludeCommissionFromSalary,
        sal,
        userTotalPayment
      });
      
      // Optimize edilmiş planla sonuçları güncelle
      const optimizedFinanceMonth = finalPlan.findIndex(p => p.status === "🎉 Finansman alınır!") + 1;
      if (optimizedFinanceMonth > 0) {
        setResults(prev => ({
          ...prev,
          financeReceivedMonth: optimizedFinanceMonth,
          totalMonths: finalPlan.length
        }));
      }
    }
    
    setEditablePaymentPlan(finalPlan); // Düzenlenebilir kopya
  };

  // Belirli bir ayda teslim için hesaplama fonksiyonu
  const calculateForTargetMonth = (targetMonth, params) => {
    const { total, targetSavings, monthlyCommission, commInst, excludeCommissionFromSalary, sal, userTotalPayment } = params;
    
    if (targetMonth < 5) {
      alert('Finansman en erken 5. ayda alınabilir.');
      return null;
    }
    
    // Peşinat
    const downPaymentAmount = inputs.downPayment * 1000000;
    
    // Hedef aya kadar ödenmesi gereken tutar (hedef tasarruf - peşinat)
    const remainingForTarget = targetSavings - downPaymentAmount;
    
    if (remainingForTarget <= 0) {
      // Peşinat zaten hedefe ulaştırıyor
      return calculateNormalPlan(params, targetMonth);
    }
    
    // Hedef aya kadar gereken aylık taksit
    const requiredMonthlyInstallment = Math.ceil(remainingForTarget / targetMonth);
    
    // Maksimum ödeme kapasitesi kontrolü
    let maxMonthlyCapacity;
    if (userTotalPayment) {
      maxMonthlyCapacity = userTotalPayment;
    } else {
      maxMonthlyCapacity = sal;
    }
    
    if (!excludeCommissionFromSalary) {
      maxMonthlyCapacity -= monthlyCommission;
    }
    
    if (requiredMonthlyInstallment > maxMonthlyCapacity) {
      alert(`${targetMonth}. ayda finansman alabilmek için aylık ${formatCurrency(requiredMonthlyInstallment)} ödeme gerekiyor, ancak maksimum kapasiteniz ${formatCurrency(maxMonthlyCapacity)}. Daha uzun bir süre seçin veya ödeme kapasitesini artırın.`);
      return null;
    }
    
    // Plan oluştur
    const plan = [];
    let cumulativePaid = downPaymentAmount;
    
    for (let i = 1; i <= targetMonth; i++) {
      const remainingDebt = total - cumulativePaid;
      const monthlyPayment = Math.min(requiredMonthlyInstallment, remainingDebt);
      const komisyonAy = i <= commInst ? monthlyCommission : 0;
      
      cumulativePaid += monthlyPayment;
      
      let status = "Tasarruf dönemi";
      if (i === targetMonth) {
        status = "🎉 Finansman alınır!";
      }
      
      plan.push({
        month: i,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment,
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - downPaymentAmount),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, total - cumulativePaid)),
        status: status
      });
    }
    
    // Finansman aldıktan sonraki aylar (eğer borç kaldıysa)
    let monthCounter = targetMonth + 1;
    while (cumulativePaid < total && monthCounter <= 200) {
      const remainingDebt = total - cumulativePaid;
      const monthlyPayment = Math.min(maxMonthlyCapacity, remainingDebt);
      const komisyonAy = monthCounter <= commInst ? monthlyCommission : 0;
      
      cumulativePaid += monthlyPayment;
      
      plan.push({
        month: monthCounter,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment,
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - downPaymentAmount),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, total - cumulativePaid)),
        status: "Ödeme dönemi"
      });
      
      monthCounter++;
    }
    
    return plan;
  };

  // Normal plan hesaplama fonksiyonu (optimize olmayan)
  const calculateNormalPlan = (params, financeMonth = null) => {
    const { total, targetSavings, monthlyCommission, commInst, excludeCommissionFromSalary, sal, userTotalPayment } = params;
    
    // Maksimum aylık ödeme kapasitesini hesapla
    let maxMonthlyCapacity;
    if (userTotalPayment) {
      maxMonthlyCapacity = userTotalPayment;
    } else {
      maxMonthlyCapacity = sal;
    }
    
    if (!excludeCommissionFromSalary) {
      maxMonthlyCapacity -= monthlyCommission;
    }
    
    const plan = [];
    let cumulativePaid = inputs.downPayment * 1000000;
    let financeReceivedMonth = financeMonth;
    let monthCounter = 1;
    
    while (cumulativePaid < total && monthCounter <= 200) {
      const remainingDebt = total - cumulativePaid;
      const monthlyPayment = Math.min(maxMonthlyCapacity, remainingDebt);
      const komisyonAy = monthCounter <= commInst ? monthlyCommission : 0;
      const previousCumulative = cumulativePaid;
      
      cumulativePaid += monthlyPayment;
      
      // Finansman alınacak ayı belirle (sadece financeMonth verilmemişse)
      if (financeReceivedMonth === null && previousCumulative < targetSavings && cumulativePaid >= targetSavings && monthCounter >= 5) {
        financeReceivedMonth = monthCounter;
      }
      
      // Durum belirleme
      let status = "Tasarruf dönemi";
      if (financeReceivedMonth !== null) {
        if (monthCounter === financeReceivedMonth) {
          status = "🎉 Finansman alınır!";
        } else if (monthCounter > financeReceivedMonth) {
          status = "Ödeme dönemi";
        }
      }
      
      plan.push({
        month: monthCounter,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment,
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - inputs.downPayment * 1000000),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, total - cumulativePaid)),
        status: status
      });
      
      monthCounter++;
    }
    
    return plan;
  };

  // En erken teslim için optimize etme fonksiyonu
  const optimizeForEarliestDelivery = (originalPlan, params) => {
    const { total, targetSavings, monthlyCommission, commInst, excludeCommissionFromSalary, sal, userTotalPayment } = params;
    
    // Maksimum aylık ödeme kapasitesini hesapla
    let maxMonthlyCapacity;
    if (userTotalPayment) {
      maxMonthlyCapacity = userTotalPayment;
    } else {
      maxMonthlyCapacity = sal;
    }
    
    // Komisyon çıkarılacaksa düş
    if (!excludeCommissionFromSalary) {
      maxMonthlyCapacity -= monthlyCommission;
    }
    
    const optimizedPlan = [];
    let cumulativePaid = inputs.downPayment * 1000000; // Peşinat
    let financeReceivedMonth = null;
    let monthCounter = 1;
    
    // Hedefe ulaşana kadar maksimum taksit kullan
    while (cumulativePaid < total) {
      const remainingForTarget = targetSavings - cumulativePaid;
      const remainingTotal = total - cumulativePaid;
      
      // Bu ay ödenecek tutar
      let monthlyPayment;
      if (remainingForTarget > 0 && monthCounter < 5) {
        // Henüz hedefe ulaşmadık ve 5. aydan önce - mevcut planı kullan
        const originalPayment = originalPlan[monthCounter - 1]?.savingsInstallmentRaw || maxMonthlyCapacity;
        monthlyPayment = Math.min(originalPayment, remainingTotal);
      } else if (remainingForTarget > 0 && monthCounter >= 5) {
        // 5. aydan sonra ve henüz hedefe ulaşmadık - maksimum kullan
        monthlyPayment = Math.min(maxMonthlyCapacity, remainingTotal);
      } else {
        // Hedefe ulaştık, normal ödeme devam et
        monthlyPayment = Math.min(maxMonthlyCapacity, remainingTotal);
      }
      
      // Komisyon her zaman tabloda görünür
      const komisyonAy = monthCounter <= commInst ? monthlyCommission : 0;
      const previousCumulative = cumulativePaid;
      cumulativePaid += monthlyPayment;
      
      // Finansman alınacak ay kontrolü
      if (financeReceivedMonth === null && previousCumulative < targetSavings && cumulativePaid >= targetSavings && monthCounter >= 5) {
        financeReceivedMonth = monthCounter;
      }
      
      // Durum belirleme
      let status = "Tasarruf dönemi";
      if (financeReceivedMonth && monthCounter === financeReceivedMonth) {
        status = "🎉 Finansman alınır!";
      } else if (financeReceivedMonth && monthCounter > financeReceivedMonth) {
        status = "Ödeme dönemi";
      }
      
      optimizedPlan.push({
        month: monthCounter,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment,
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - inputs.downPayment * 1000000),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, total - cumulativePaid)),
        status: status
      });
      
      monthCounter++;
      if (monthCounter > 200) break; // Güvenlik
    }
    
    return optimizedPlan;
  };

  // Taksit güncelleme fonksiyonu
  const updateInstallment = (monthIndex, newAmount) => {
    const newAmountNum = parseFloat(newAmount.toString().replace(/[.,]/g, '')) || 0;
    
    // Minimum taksit kontrolü - komisyon taksitinden 10K düşürülebilir
    const totalCommission = inputs.totalNeed * 1000000 * inputs.commissionRate / 100;
    const monthlyCommissionCheck = totalCommission / inputs.commissionInstallments;
    const minInstallment = Math.max(monthlyCommissionCheck - 10000, 1000); // En az 1000 TL
    
    if (newAmountNum < minInstallment && newAmountNum > 0) {
      alert(`Minimum taksit tutarı ${formatCurrency(minInstallment)} TL olmalıdır.`);
      return;
    }
    
    const totalAmount = inputs.totalNeed * 1000000;
    const targetAmount = totalAmount * inputs.targetRatio / 100;
    const commission = totalAmount * inputs.commissionRate / 100;
    const monthlyCommission = commission / inputs.commissionInstallments;
    
    // Yeni plan oluştur
    const newPlan = [];
    let cumulativePaid = inputs.downPayment * 1000000; // Peşinat
    let financeReceivedMonth = null;
    let monthCounter = 1;
    
    // Değişen aya kadar mevcut planı koru
    for (let i = 0; i < monthIndex && i < editablePaymentPlan.length; i++) {
      const monthlyPayment = editablePaymentPlan[i].savingsInstallmentRaw || 0;
      const komisyonAy = i < inputs.commissionInstallments ? monthlyCommission : 0;
      
      cumulativePaid += monthlyPayment;
      
      // Finansman alınacak ayı kontrol et
      if (financeReceivedMonth === null && cumulativePaid >= targetAmount && i >= 4) {
        financeReceivedMonth = i + 1;
      }
      
      let status = "Tasarruf dönemi";
      if (financeReceivedMonth !== null) {
        if (i + 1 === financeReceivedMonth) {
          status = "🎉 Finansman alınır!";
        } else if (i + 1 > financeReceivedMonth) {
          status = "Ödeme dönemi";
        }
      }
      
      newPlan.push({
        month: i + 1,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment, // Ham değer TextField için
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - inputs.downPayment * 1000000),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, totalAmount - cumulativePaid)),
        status: status
      });
      
      monthCounter++;
    }
    
    // Değişen aydan başlayarak yeniden hesapla
    let monthlyPayment = newAmountNum;
    
    while (cumulativePaid < totalAmount) {
      const remainingDebt = totalAmount - cumulativePaid;
      monthlyPayment = Math.min(monthlyPayment, remainingDebt);
      
      if (monthlyPayment <= 0) break;
      
      const currentMonth = monthCounter - 1;
      const komisyonAy = currentMonth < inputs.commissionInstallments ? monthlyCommission : 0;
      const previousCumulative = cumulativePaid;
      
      cumulativePaid += monthlyPayment;
      
      // Finansman alınacak ayı belirle (sadece bir kez)
      if (financeReceivedMonth === null && previousCumulative < targetAmount && cumulativePaid >= targetAmount && currentMonth >= 4) {
        financeReceivedMonth = monthCounter;
      }
      
      // Durum belirleme
      let status = "Tasarruf dönemi";
      if (financeReceivedMonth !== null) {
        if (monthCounter === financeReceivedMonth) {
          status = "🎉 Finansman alınır!";
        } else if (monthCounter > financeReceivedMonth) {
          status = "Ödeme dönemi";
        }
      }
      
      newPlan.push({
        month: monthCounter,
        savingsInstallment: formatCurrency(monthlyPayment),
        savingsInstallmentRaw: monthlyPayment, // Ham değer TextField için
        commissionInstallment: formatCurrency(komisyonAy),
        totalPayment: formatCurrency(monthlyPayment + komisyonAy),
        accumulatedSavings: formatCurrency(cumulativePaid - inputs.downPayment * 1000000),
        paidTotal: formatCurrency(cumulativePaid),
        remainingDebt: formatCurrency(Math.max(0, totalAmount - cumulativePaid)),
        status: status
      });
      
      monthCounter++;
      
      // Sonsuz döngü koruması
      if (monthCounter > 200) break;
    }
    
    setEditablePaymentPlan(newPlan);
    
    // Üst kısımdaki sonuçları da güncelle
    const newFinanceReceivedMonth = financeReceivedMonth || 0;
    const newTotalMonths = newPlan.length;
    
    // İlk ayın toplam ödemesi (taksit + komisyon)
    const firstMonthTaksit = newPlan[0]?.savingsInstallmentRaw || 0;
    const firstMonthKomisyon = inputs.commissionInstallments > 0 ? monthlyCommission : 0;
    const firstMonthTotal = firstMonthTaksit + firstMonthKomisyon;
    const newSalaryRatio = (firstMonthTotal / (inputs.salary * 1000) * 100).toFixed(2);
    
    setResults(prev => ({
      ...prev,
      financeReceivedMonth: newFinanceReceivedMonth,
      totalMonths: newTotalMonths,
      firstMonthPayment: formatCurrency(firstMonthTotal),
      salaryRatio: newSalaryRatio + '%'
    }));
  };

  // Geçici değer değişimi (anında UI güncellemesi, doğrulama yok)
  const handleTempValueChange = (monthIndex, value) => {
    setTempValues(prev => ({
      ...prev,
      [monthIndex]: value
    }));
  };

  // Blur olduğunda doğrulama ve güncelleme
  const handleInstallmentBlur = (monthIndex) => {
    const newValue = tempValues[monthIndex];
    if (newValue !== undefined && newValue !== '') {
      updateInstallment(monthIndex, newValue);
    }
    // Geçici değeri temizle
    setTempValues(prev => {
      const updated = { ...prev };
      delete updated[monthIndex];
      return updated;
    });
  };

  // Enter tuşuna basıldığında da doğrulama yap
  const handleInstallmentKeyPress = (e, monthIndex) => {
    if (e.key === 'Enter') {
      handleInstallmentBlur(monthIndex);
      e.target.blur(); // Focus'u kaldır
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom align="center">
          Tasarruf Finansmanı Hesaplayıcı
        </Typography>
        <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            📝 <strong>Kullanım:</strong> Tutarları milyon cinsinden (örn: 5 = 5M TL), maaş/ödemeyi bin cinsinden (örn: 90 = 90K TL) girin.<br/>
            💡 <strong>İpucu:</strong> "Toplam Aylık Ödeme" doldurursanız maaş yerine kullanılır. Taksitler minimum (komisyon - 10K) seviyesine düşürülebilir.<br/>
            🎯 <strong>Yeni:</strong> "Hedef Teslim Ayı" belirtirseniz o aya özel hesaplama yapılır ve otomatik taksit tutarı belirlenir.
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Toplam İhtiyaç Tutarı"
                name="totalNeed"
                type="number"
                value={inputs.totalNeed}
                onChange={handleInputChange}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₺</InputAdornment>,
                }}
                placeholder="5 (5 Milyon TL)"
                helperText="Milyon cinsinden girin (örn: 5 = 5.000.000 TL)"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Peşin Tutar"
                name="downPayment"
                type="number"
                value={inputs.downPayment}
                onChange={handleInputChange}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₺</InputAdornment>,
                }}
                placeholder="2 (2 Milyon TL)"
                helperText="Milyon cinsinden girin (örn: 2 = 2.000.000 TL)"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Hedef Oran"
                name="targetRatio"
                type="number"
                value={inputs.targetRatio}
                onChange={handleInputChange}
                InputProps={{
                  endAdornment: <InputAdornment position="end">%</InputAdornment>,
                }}
                placeholder="40"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Komisyon Oranı"
                name="commissionRate"
                type="number"
                value={inputs.commissionRate}
                onChange={handleInputChange}
                InputProps={{
                  endAdornment: <InputAdornment position="end">%</InputAdornment>,
                }}
                placeholder="7"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Komisyon Taksit Sayısı"
                name="commissionInstallments"
                type="number"
                value={inputs.commissionInstallments}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Maaş"
                name="salary"
                type="number"
                value={inputs.salary}
                onChange={handleInputChange}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₺</InputAdornment>,
                }}
                placeholder="90 (90.000 TL)"
                helperText="Bin cinsinden girin (örn: 90 = 90.000 TL)"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Toplam Aylık Ödeme (Opsiyonel)"
                name="totalMonthlyPayment"
                type="number"
                value={inputs.totalMonthlyPayment}
                onChange={handleInputChange}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₺</InputAdornment>,
                }}
                placeholder="90 (90.000 TL)"
                helperText="Bin cinsinden - Bu doluysa maaş yerine kullanılır"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Hedef Teslim Ayı (Opsiyonel)"
                name="targetDeliveryMonth"
                type="number"
                value={inputs.targetDeliveryMonth}
                onChange={handleInputChange}
                placeholder="10"
                helperText="Belirli bir ayda finansman almak istiyorsanız (min 5. ay)"
                InputProps={{
                  inputProps: { min: 5, max: 120 }
                }}
              />
            </Grid>
            
            {/* Hesaplama Seçenekleri */}
            <Grid item xs={12}>
              <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
                🎯 Hesaplama Seçenekleri
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={inputs.optimizePayments}
                    onChange={handleInputChange}
                    name="optimizePayments"
                    disabled={!!inputs.targetDeliveryMonth}
                  />
                }
                label="En Erken Teslim İçin Optimize Et"
              />
              <Typography variant="body2" color="text.secondary">
                {inputs.targetDeliveryMonth ? 
                  "Hedef ay belirtildiğinde otomatik hesaplanır" :
                  "Maksimum taksitlerle en hızlı ödeme planı oluşturur"
                }
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={inputs.excludeCommissionFromSalary}
                    onChange={handleInputChange}
                    name="excludeCommissionFromSalary"
                  />
                }
                label="Komisyonu Maaştan Çıkarma"
              />
              <Typography variant="body2" color="text.secondary">
                Kredi kartı taksitini ayrı ödeme olarak hesaba katmaz
              </Typography>
            </Grid>
            
            <Grid item xs={12}>
              <Button
                fullWidth
                variant="contained"
                color="primary"
                size="large"
                onClick={calculate}
              >
                Hesapla
              </Button>
            </Grid>
          </Grid>
        </Paper>
        {Object.keys(results).length > 0 && (
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Sonuçlar
            </Typography>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={6}>
                <Typography><strong>Hedef Tasarruf:</strong> {results.targetSavings}</Typography>
                <Typography><strong>Alınacak Tutar:</strong> {results.receivedAmount}</Typography>
                <Typography><strong>Toplam Komisyon:</strong> {results.totalCommission}</Typography>
                <Typography><strong>Aylık Komisyon:</strong> {results.monthlyCommission}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography><strong>Finansman Alınacağı Ay:</strong> {results.financeReceivedMonth}. ay</Typography>
                <Typography><strong>Toplam Ödeme Süresi:</strong> {results.totalMonths} ay</Typography>
                <Typography><strong>Aylık Taksit:</strong> {results.monthlyInstallment}</Typography>
                <Typography><strong>İlk Ay Toplam:</strong> {results.firstMonthPayment}</Typography>
                <Typography><strong>Maaşa Oranı:</strong> {results.salaryRatio}</Typography>
              </Grid>
            </Grid>
            
                        {editablePaymentPlan && editablePaymentPlan.length > 0 && (
              <>
                <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                  Ödeme Planı (Taksitleri Düzenleyebilirsiniz)
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  💡 Taksit tutarlarını değiştirerek planı güncelleyebilirsiniz. En erken 5. ayda finansman alabilirsiniz.
                </Typography>
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Ay</TableCell>
                        <TableCell>Tasarruf Taksiti</TableCell>
                        <TableCell>Komisyon Taksiti</TableCell>
                        <TableCell>Toplam Ödeme</TableCell>
                        <TableCell>Ödenmiş Toplam</TableCell>
                        <TableCell>Durum</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {editablePaymentPlan.map((row, index) => (
                        <TableRow key={index} sx={{ 
                          backgroundColor: row.status === "🎉 Finansman alınır!" ? '#e8f5e8' : 'inherit' 
                        }}>
                          <TableCell>{row.month}</TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={tempValues[index] !== undefined ? tempValues[index] : (row.savingsInstallmentRaw || '')}
                              onChange={(e) => handleTempValueChange(index, e.target.value)}
                              onBlur={() => handleInstallmentBlur(index)}
                              onKeyPress={(e) => handleInstallmentKeyPress(e, index)}
                              InputProps={{
                                startAdornment: <InputAdornment position="start">₺</InputAdornment>,
                              }}
                              sx={{ width: 120 }}
                            />
                          </TableCell>
                          <TableCell>{row.commissionInstallment}</TableCell>
                          <TableCell><strong>{row.totalPayment}</strong></TableCell>
                          <TableCell>{row.paidTotal}</TableCell>
                          <TableCell>
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                fontWeight: row.status === "🎉 Finansman alınır!" ? 'bold' : 'normal',
                                color: row.status === "🎉 Finansman alınır!" ? 'success.main' : 'inherit'
                              }}
                            >
                              {row.status}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </Paper>
        )}
      </Container>
    </ThemeProvider>
  );
}

export default App;
