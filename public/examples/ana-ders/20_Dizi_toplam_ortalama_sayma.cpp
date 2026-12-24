#include <iostream>
using namespace std;

int main()
{
    int notlar[5] = {60, 75, 80, 45, 90};
    int toplam = 0;
    int gecen = 0;
    for (int i = 0; i < 5; i++)
    {
        toplam = toplam + notlar[i];
        if (notlar[i] >= 70)
        {
            gecen++;
        }
    }
    float ort = (float)toplam / 5;
    cout << toplam << " " << ort << " "
        << gecen << endl;
    return 0;
}
